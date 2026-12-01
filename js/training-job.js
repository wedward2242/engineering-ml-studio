// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 UK Research and Innovation (UKRI)
//
// The compute part of a Project-mode Train click, as one pure function (WORKPLAN D3b; design in
// docs/WORKER_TRAINING_PROPOSAL.md). The same function runs on the main thread (fallback) and inside
// the training web worker, so both give bit-identical results (tests/training-gate.spec.js).
//
// Input: a plain "job" object (the raw rows, the split as row positions, and every setting the old
// trainAndEvaluate read from the form). Output: plain data — no DOM, no state, no closures — so it can
// cross the worker boundary by structured cloning. The code below is moved, not changed: the order of
// every computation is the one trainAndEvaluate used before D3b.
(function (global) {
  'use strict';

  function ensureTransformedSets(sets) {
    for (const [name, set] of Object.entries(sets)) if (!set.X.length) throw new Error(`No ${name} rows remain after preprocessing. Adjust the missing-value rules or split.`);
  }

  async function computeTraining(job, hooks) {
    const MLCore = global.MLCore, LRSPlatform = global.LRSPlatform, LRSValidation = global.LRSValidation;
    hooks = hooks || {};
    const reportProgress = typeof hooks.progress === 'function' ? hooks.progress : () => {};
    const isCancelled = typeof hooks.isCancelled === 'function' ? hooks.isCancelled : () => false;
    const rows = job.rows, seed = job.seed, modelType = job.modelType, warnings = [];
    const split = {};
    for (const name of ['training', 'validation', 'test']) split[name] = job.splitIndices[name].map(index => ({ row: rows[index], index }));
    const selectedFeatures = job.selectedFeatures, preprocessConfig = job.preprocessConfig;
    const raw = {
      training: split.training.map(e => e.row), validation: split.validation.map(e => e.row), test: split.test.map(e => e.row)
    };
    const preprocessor = MLCore.fitPreprocessor(raw.training, selectedFeatures, preprocessConfig, job.profiles);
    if (!preprocessor.outputNames.length) throw new Error('No processed features remain. Check categorical encoding and feature selection.');
    const transformed = {
      training: MLCore.transformRows(raw.training, preprocessor, job.target, true),
      validation: MLCore.transformRows(raw.validation, preprocessor, job.target, true),
      test: MLCore.transformRows(raw.test, preprocessor, job.target, true)
    };
    ensureTransformedSets(transformed);
    const targetTransform = MLCore.fitTargetTransform(transformed.training.y, job.targetTransformType);
    const yTransformed = {
      training: MLCore.applyTargetTransform(transformed.training.y, targetTransform),
      validation: MLCore.applyTargetTransform(transformed.validation.y, targetTransform),
      test: MLCore.applyTargetTransform(transformed.test.y, targetTransform)
    };
    const manualParams = job.manualParams, tuningConfig = job.tuningConfig;
    const automaticSubsetSearch = modelType === 'gp' && manualParams.gpMode === 'auto';
    reportProgress(.08, (tuningConfig.mode === 'manual' && !automaticSubsetSearch) || modelType === 'linear' ? 'Using manual hyperparameters…' : 'Tuning on the validation set…');
    const tuning = await MLCore.tuneModel(
      modelType, transformed.training.X, yTransformed.training, transformed.validation.X, yTransformed.validation,
      tuningConfig.mode, manualParams, tuningConfig, seed,
      (p, m) => reportProgress(.08 + p * .30, m), isCancelled
    );
    if (isCancelled()) throw new Error('Training cancelled.');
    reportProgress(.40, 'Fitting the selected model on training data only…');
    const uncertaintyEnabled = job.uncertaintyEnabled;
    const intervalLevel = job.intervalLevel;
    const finalParams = { ...tuning.bestParams };
    if (modelType === 'quantile') { finalParams.lowerQuantile = Math.max(0.001, (1 - intervalLevel) / 2); finalParams.upperQuantile = Math.min(0.999, 1 - (1 - intervalLevel) / 2); }
    if (['tree', 'forest', 'ann', 'gboost'].includes(modelType)) {
      finalParams._validationX = transformed.validation.X;
      finalParams._validationY = yTransformed.validation;
    }
    if (modelType === 'ann') {
      finalParams.ensembleSize = uncertaintyEnabled && finalParams.uncertaintyMethod === 'ensemble'
        ? Math.max(2, Number(finalParams.ensembleSize) || 3) : 1;
    }
    const adapter = LRSPlatform.getModelAdapter(modelType);
    let model = await adapter.fit(transformed.training.X, yTransformed.training, finalParams, seed,
      (p, m) => reportProgress(.40 + p * .18, m), isCancelled);
    MLCore.fitSmearing(targetTransform, yTransformed.training, adapter.predict(model, transformed.training.X));
    // Models without an interval theory of their own are calibrated on the validation rows
    // (split-conformal; audit B8/B9 and the 2026-11-29 coverage survey).
    const conformalModels = ['ridge', 'elasticnet', 'robust', 'tree', 'forest', 'gboost', 'knn', 'ann'];
    if (uncertaintyEnabled && conformalModels.includes(modelType) && transformed.validation.X.length) {
      MLCore.conformalCalibrate(model, transformed.validation.X, yTransformed.validation);
    }
    if (uncertaintyEnabled && modelType === 'ridge' && (!model.conformal || MLCore.conformalHalfWidth(model, intervalLevel) == null)) {
      model = await MLCore.attachBootstrapUncertainty(model, transformed.training.X, yTransformed.training, job.bootstrapSamples, seed,
        (p, m) => reportProgress(.58 + p * .17, m), isCancelled);
    }
    if (isCancelled()) throw new Error('Training cancelled.');
    // Iterative fits that stopped at their iteration limit say so (audit B10).
    const fits = model.kind === 'quantile' ? [model.lowerModel, model.centerModel, model.upperModel] : [model];
    if (fits.some(fit => fit && fit.converged === false)) warnings.push(`${adapter.label} stopped at its iteration limit before converging, so its coefficients may be inaccurate. Increase the maximum iterations, or check for nearly duplicate inputs.`);
    reportProgress(.76, 'Calculating point and interval diagnostics…');
    const evaluation = {}, diagnosticData = {}; let uncertaintyMethod = 'Disabled'; let uncertaintyNote = '';
    const splitConfig = job.splitConfig;
    for (const name of ['training', 'validation', 'test']) {
      const intervalResult = uncertaintyEnabled ? adapter.predictWithIntervals(model, transformed[name].X, intervalLevel) : { prediction: adapter.predict(model, transformed[name].X), lower: null, upper: null, method: 'Disabled', note: '' };
      const prediction = MLCore.inverseTargetTransform(intervalResult.prediction, targetTransform, true);
      let lower = intervalResult.lower ? MLCore.inverseTargetTransform(intervalResult.lower, targetTransform, false) : null;
      let upper = intervalResult.upper ? MLCore.inverseTargetTransform(intervalResult.upper, targetTransform, false) : null;
      if (lower && upper) for (let i = 0; i < prediction.length; i++) { const lo = Math.min(lower[i], upper[i], prediction[i]), hi = Math.max(lower[i], upper[i], prediction[i]); lower[i] = lo; upper[i] = hi; }
      const pointMetrics = MLCore.metrics(transformed[name].y, prediction), uncertaintyMetrics = MLCore.intervalMetrics(transformed[name].y, lower, upper, intervalLevel);
      evaluation[name] = { pointMetrics, uncertaintyMetrics };
      uncertaintyMethod = intervalResult.method; uncertaintyNote = intervalResult.note;
      diagnosticData[name] = transformed[name].rowIndices.map((rawPosition, i) => {
        const entry = split[name][rawPosition], row = entry.row;
        const features = {}; selectedFeatures.forEach(feature => { features[feature] = row[feature]; });
        const metadata = {};
        [splitConfig.sourceColumn, splitConfig.regimeColumn, splitConfig.timeColumn].filter(Boolean).forEach(column => { metadata[column] = row[column]; });
        return {
          sourceRow: entry.index + 2, rawIndex: entry.index, actual: transformed[name].y[i], prediction: prediction[i],
          residual: transformed[name].y[i] - prediction[i], lower: lower ? lower[i] : null, upper: upper ? upper[i] : null,
          covered: lower && upper ? transformed[name].y[i] >= lower[i] && transformed[name].y[i] <= upper[i] : null,
          features, metadata
        };
      });
    }
    let crossValidation = null;
    if (job.crossValidation && job.crossValidation.enabled && !job.skipCrossValidation) {
      reportProgress(.79, 'Running fold-safe cross-validation on training data…');
      crossValidation = await MLCore.crossValidateRaw(raw.training, job.target, selectedFeatures, preprocessConfig, job.profiles, targetTransform.type,
        modelType, { ...tuning.bestParams, ensembleSize: 1, _validationX: undefined, _validationY: undefined }, job.crossValidation.folds, seed,
        (p, m) => reportProgress(.79 + p * .17, m), isCancelled);
    }
    if (isCancelled()) throw new Error('Training cancelled.');
    const storedModelParameters = { ...finalParams };
    delete storedModelParameters._validationX; delete storedModelParameters._validationY;
    return {
      preprocessor, targetTransform, model, modelParameters: storedModelParameters,
      tuning: { bestValidationRmse: tuning.bestValidationRmse, trials: tuning.trials, candidateCount: tuning.candidateCount },
      uncertainty: { method: uncertaintyMethod, note: uncertaintyNote, mcPasses: modelType === 'ann' ? Number(finalParams.mcPasses) || 50 : null,
        ensembleSize: modelType === 'ann' ? Number(finalParams.ensembleSize) || 1 : null },
      evaluation, diagnosticData, crossValidation, warnings,
      // Opt-in combination check (WORKPLAN §8, 2026-11-29): stores up to 2,000 training rows' numeric inputs.
      combinationReference: job.storeCombinationReference ? LRSValidation.buildCombinationReference(raw.training, raw.validation, preprocessor, seed) : null,
      dataQuality: LRSValidation.analyseDataQuality(rows, job.headers, job.profiles, { target: job.target, selectedFeatures })
    };
  }

  global.EMSTrainingJob = Object.freeze({ computeTraining });
})(typeof window !== 'undefined' ? window : self);
