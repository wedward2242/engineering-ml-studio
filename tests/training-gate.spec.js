// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 UK Research and Innovation (UKRI)
//
// D3b gate (WORKPLAN §6, D3b): moving training into a web worker must not change WHAT is computed.
// This trains every model through the real Project-mode Train button with fixed settings and compares
// every metric, prediction and interval bound with a baseline recorded from the main-thread
// implementation BEFORE the refactor (tests/fixtures/training-gate-baseline.json). Equality is exact:
// the same JavaScript runs in the worker, so results must be bit-identical.
//
// Re-record the baseline only for a deliberate change to the calculations, never to make this pass:
//   EMS_GATE_RECORD=1 npx playwright test tests/training-gate.spec.js

const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const BASELINE = path.join(__dirname, 'fixtures', 'training-gate-baseline.json');
const RECORD = process.env.EMS_GATE_RECORD === '1';
const EX = name => path.join(__dirname, '..', 'examples', name);

// [label, file, target, model, options]
const CASES = [
  ['linear', 'pipe_pressure_drop_sample.csv', 'pressure_drop_kpa', 'linear', {}],
  ['polynomial', 'pipe_pressure_drop_sample.csv', 'pressure_drop_kpa', 'polynomial', {}],
  ['ridge', 'pipe_pressure_drop_sample.csv', 'pressure_drop_kpa', 'ridge', {}],
  ['elasticnet', 'pipe_pressure_drop_sample.csv', 'pressure_drop_kpa', 'elasticnet', {}],
  ['robust', 'pipe_pressure_drop_sample.csv', 'pressure_drop_kpa', 'robust', {}],
  ['tree', 'pipe_pressure_drop_sample.csv', 'pressure_drop_kpa', 'tree', {}],
  ['forest', 'pipe_pressure_drop_sample.csv', 'pressure_drop_kpa', 'forest', {}],
  ['gboost', 'pipe_pressure_drop_sample.csv', 'pressure_drop_kpa', 'gboost', {}],
  ['knn', 'pipe_pressure_drop_sample.csv', 'pressure_drop_kpa', 'knn', {}],
  ['quantile', 'pipe_pressure_drop_sample.csv', 'pressure_drop_kpa', 'quantile', {}],
  ['gp', 'pipe_pressure_drop_sample.csv', 'pressure_drop_kpa', 'gp', {}],
  ['ann', 'pipe_pressure_drop_sample.csv', 'pressure_drop_kpa', 'ann', {}],
  // Cross-validation, a tuning search, a log target transform and the combination check.
  ['forest+cv', 'steel_tensile_strength_sample.csv', 'yield_strength_mpa', 'forest', { cv: true }],
  ['polynomial+grid', 'steel_tensile_strength_sample.csv', 'yield_strength_mpa', 'polynomial', { tuning: 'grid' }],
  ['ridge+log+combination', 'convective_cooling_sample.csv', 'heat_dissipation_w', 'ridge', { transform: 'log', combination: true }],
  ['ann+cv', 'orifice_flow_sample.csv', 'flow_rate_m3_s', 'ann', { cv: true }],
  // Categorical inputs (one-hot encoding).
  ['linear+categorical', 'house_prices_sample.csv', 'price', 'linear', {}],
];

async function trainCase(page, [label, file, target, model, opt], mode) {
  await page.goto(mode === 'main' ? '/?localOnly=1&trainingWorker=0' : '/?localOnly=1');
  await page.waitForFunction(() => !!(window.LocalRegressionApp && window.EMSProjectShell));
  await page.locator('.top-nav [data-nav="project"]').click();
  await page.setInputFiles('#csvFile', EX(file));
  await expect(page.locator('#targetColumn option', { hasText: target })).toHaveCount(1);
  await page.evaluate(() => window.EMSProjectShell.goToPanel('step-features'));
  await page.selectOption('#targetColumn', target);
  await page.click('#autoFeaturesBtn');
  if (opt.transform) await page.evaluate(t => { const s = document.getElementById('targetTransform'); s.value = t; s.dispatchEvent(new Event('change', { bubbles: true })); }, opt.transform);
  await page.evaluate(() => window.EMSProjectShell.goToPanel('step-model'));
  await page.evaluate(t => { const r = document.querySelector(`#step-model input[name="modelType"][value="${t}"]`); r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); }, model);
  if (opt.tuning) await page.evaluate(m => { const t = document.getElementById('tuningMode'); t.value = m; t.dispatchEvent(new Event('change', { bubbles: true })); }, opt.tuning);
  await page.evaluate(() => window.EMSProjectShell.goToPanel('step-split'));
  if (opt.cv) await page.evaluate(() => { const c = document.getElementById('enableCV'); if (!c.checked) c.click(); });
  if (opt.combination) await page.evaluate(() => { const c = document.getElementById('storeCombinationReference'); if (!c.checked) c.click(); });
  const before = await page.evaluate(() => window.LocalRegressionApp.state.artifact && window.LocalRegressionApp.state.artifact.experimentId);
  await page.click('#trainBtn');
  await expect.poll(() => page.evaluate(() => window.LocalRegressionApp.state.artifact && window.LocalRegressionApp.state.artifact.experimentId), { timeout: 240_000 }).not.toBe(before);
  // Everything computed, nothing time- or identity-dependent.
  const runner = await page.evaluate(() => window.LocalRegressionApp.state.lastTrainingRunner);
  expect(runner, 'where the training ran').toBe(mode);
  return page.evaluate(() => {
    const a = window.LocalRegressionApp.state.artifact;
    const rows = name => a.diagnosticData[name].map(d => [d.sourceRow, d.actual, d.prediction, d.lower, d.upper]);
    return {
      evaluation: a.evaluation, uncertainty: { method: a.uncertainty.method, note: a.uncertainty.note },
      tuning: { bestValidationRmse: a.tuning.bestValidationRmse, candidateCount: a.tuning.candidateCount },
      modelParameters: a.modelParameters, splitSummary: a.splitSummary, targetTransform: a.targetTransform,
      preprocessorOutputs: a.preprocessor.outputNames,
      combination: a.combinationReference ? { rows: a.combinationReference.rows.length, threshold: a.combinationReference.threshold } : null,
      diagnostics: { training: rows('training'), validation: rows('validation'), test: rows('test') }
    };
  });
}

// Both execution paths must reproduce the baseline: the training worker (default) and the main-thread
// fallback (?trainingWorker=0).
for (const mode of RECORD ? ['main'] : ['worker', 'main']) test.describe(`D3b gate (${mode}): training results are unchanged, bit for bit`, () => {
  test.describe.configure({ mode: 'serial' });
  const results = {};
  for (const c of CASES) {
    test(`${c[0]}`, async ({ page }) => {
      test.setTimeout(300_000);
      const got = JSON.parse(JSON.stringify(await trainCase(page, c, mode)));   // as stored: plain JSON
      results[c[0]] = got;
      if (RECORD) return;
      const baseline = JSON.parse(fs.readFileSync(BASELINE, 'utf8'));
      expect(baseline[c[0]], `no baseline for ${c[0]}`).toBeTruthy();
      expect(got).toEqual(baseline[c[0]]);
    });
  }
  test.afterAll(() => {
    if (RECORD) fs.writeFileSync(BASELINE, JSON.stringify(results));
  });
});
