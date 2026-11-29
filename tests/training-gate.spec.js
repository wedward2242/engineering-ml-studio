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
  // Added after the independent D3b review (baseline re-recorded from the pre-refactor commit af94820):
  ['forest+random-search', 'steel_tensile_strength_sample.csv', 'yield_strength_mpa', 'forest', { tuning: 'random' }],
  ['tree+lhs', 'convective_cooling_sample.csv', 'heat_dissipation_w', 'tree', { tuning: 'lhs' }],
  ['gp+auto-subset', 'pipe_pressure_drop_sample.csv', 'pressure_drop_kpa', 'gp', { gpAuto: true }],
  ['ridge+bootstrap', 'pipe_pressure_drop_sample.csv', 'pressure_drop_kpa', 'ridge', { pct: [85, 3, 12] }],   // 15 validation rows: no conformal calibration
  ['forest+source-split', 'chf_sample.csv', 'chf_kw_m2', 'forest', { sourceSplit: true, dropFeature: 'source' }],
  ['linear+time-split', 'pipe_pressure_drop_sample.csv', 'pressure_drop_kpa', 'linear', { timeColumn: 'pipe_length_m' }],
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
  if (opt.dropFeature) await page.evaluate(f => document.querySelectorAll('#featureList input[type="checkbox"]').forEach(b => { if (b.dataset.feature === f && b.checked) b.click(); }), opt.dropFeature);
  if (opt.transform) await page.evaluate(t => { const s = document.getElementById('targetTransform'); s.value = t; s.dispatchEvent(new Event('change', { bubbles: true })); }, opt.transform);
  await page.evaluate(() => window.EMSProjectShell.goToPanel('step-model'));
  await page.evaluate(t => { const r = document.querySelector(`#step-model input[name="modelType"][value="${t}"]`); r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); }, model);
  if (opt.tuning) await page.evaluate(m => { const t = document.getElementById('tuningMode'); t.value = m; t.dispatchEvent(new Event('change', { bubbles: true })); }, opt.tuning);
  if (opt.gpAuto) await page.evaluate(() => { const g = document.getElementById('gpMode'); g.value = 'auto'; g.dispatchEvent(new Event('change', { bubbles: true })); });
  await page.evaluate(() => window.EMSProjectShell.goToPanel('step-split'));
  const setValue = (id, v) => page.evaluate(([i, x]) => { const e = document.getElementById(i); e.value = x; e.dispatchEvent(new Event('change', { bubbles: true })); e.dispatchEvent(new Event('input', { bubbles: true })); }, [id, String(v)]);
  if (opt.pct) { await setValue('randomTrainPct', opt.pct[0]); await setValue('randomValidationPct', opt.pct[1]); await setValue('randomTestPct', opt.pct[2]); }
  if (opt.sourceSplit) {
    await setValue('splitStrategy', 'source'); await setValue('sourceColumn', 'source');
    await page.evaluate(() => {
      const pick = (id, from, to) => { const sel = document.getElementById(id); Array.from(sel.options).forEach((o, i) => { o.selected = i >= from && i < to; }); sel.dispatchEvent(new Event('change', { bubbles: true })); };
      pick('sourceValidationValues', 0, 4); pick('sourceTestValues', 4, 8);
    });
  }
  if (opt.timeColumn) { await setValue('splitStrategy', 'time'); await setValue('timeColumn', opt.timeColumn); }
  if (opt.cv) await page.evaluate(() => { const c = document.getElementById('enableCV'); if (!c.checked) c.click(); });
  if (opt.combination) await page.evaluate(() => { const c = document.getElementById('storeCombinationReference'); if (!c.checked) c.click(); });
  const before = await page.evaluate(() => window.LocalRegressionApp.state.artifact && window.LocalRegressionApp.state.artifact.experimentId);
  await page.click('#trainBtn');
  await expect.poll(() => page.evaluate(() => window.LocalRegressionApp.state.artifact && window.LocalRegressionApp.state.artifact.experimentId), { timeout: 240_000 }).not.toBe(before);
  // Everything computed, nothing time- or identity-dependent.
  if (!RECORD) expect(await page.evaluate(() => window.LocalRegressionApp.state.lastTrainingRunner), 'where the training ran').toBe(mode);
  // Serialised in the page with non-finite numbers spelled out, so NaN, ±Infinity and null stay distinct.
  return JSON.parse(await page.evaluate(() => {
    const a = window.LocalRegressionApp.state.artifact;
    const rows = name => a.diagnosticData[name].map(d => [d.sourceRow, d.actual, d.prediction, d.lower, d.upper]);
    const dq = a.validation && a.validation.dataQuality;
    return JSON.stringify({
      evaluation: a.evaluation, uncertainty: { method: a.uncertainty.method, note: a.uncertainty.note },
      tuning: { bestValidationRmse: a.tuning.bestValidationRmse, candidateCount: a.tuning.candidateCount,
        trials: (a.tuning.trials || []).map(t => [t.validationRmse, t.params]) },
      dataQuality: dq ? { findings: (dq.findings || []).map(f => [f.code || f.type || f.id, f.severity, f.column || f.feature || null]), summary: dq.summary || null } : null,
      sampleInputs: a.diagnosticData.test.slice(0, 10).map(d => [d.features, d.metadata]),
      modelParameters: a.modelParameters, splitSummary: a.splitSummary, targetTransform: a.targetTransform,
      preprocessorOutputs: a.preprocessor.outputNames,
      combination: a.combinationReference ? { rows: a.combinationReference.rows.length, threshold: a.combinationReference.threshold } : null,
      diagnostics: { training: rows('training'), validation: rows('validation'), test: rows('test') }
    }, (key, value) => (typeof value === 'number' && !Number.isFinite(value)) ? `__${value}__` : value);
  }));
}

// Both execution paths must reproduce the baseline: the training worker (default) and the main-thread
// fallback (?trainingWorker=0).
for (const mode of RECORD ? ['main'] : ['worker', 'main']) test.describe(`D3b gate (${mode}): training results are unchanged, bit for bit`, () => {
  test.describe.configure({ mode: 'serial' });
  const results = {};
  for (const c of CASES) {
    test(`${c[0]}`, async ({ page }) => {
      test.setTimeout(300_000);
      const got = await trainCase(page, c, mode);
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
