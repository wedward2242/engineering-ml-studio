// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 UK Research and Innovation (UKRI)
//
// Opt-in combination check (decided by Wei Wang 2026-11-29, WORKPLAN §8): a reference sample of
// training rows lets stage 6 flag new combinations of conditions that a per-input range check misses.
// It stores training rows, so it must be off by default and say so clearly.

const { test, expect } = require('@playwright/test');
const path = require('path');
const fs = require('fs');

const EX = name => path.join(__dirname, '..', 'examples', name);

async function ready(page) {
  await page.addInitScript(() => { window.showSaveFilePicker = undefined; });
  await page.goto('/?localOnly=1');
  await page.waitForFunction(() => !!(window.LocalRegressionApp && window.EMSProjectShell && window.LRSValidation));
  await page.locator('.top-nav [data-nav="project"]').click();
}
async function trainChf(page, withCheck) {
  await page.setInputFiles('#csvFile', EX('chf_sample.csv'));
  await expect(page.locator('#targetColumn option', { hasText: 'chf_kw_m2' })).toHaveCount(1);
  await page.evaluate(() => window.EMSProjectShell.goToPanel('step-features'));
  await page.selectOption('#targetColumn', 'chf_kw_m2');
  await page.click('#autoFeaturesBtn');
  await page.evaluate(() => document.querySelectorAll('#featureList input[type="checkbox"]').forEach(b => { if (b.dataset.feature === 'source' && b.checked) b.click(); }));
  await page.evaluate(() => window.EMSProjectShell.goToPanel('step-split'));
  if (withCheck) await page.evaluate(() => { const c = document.getElementById('storeCombinationReference'); if (!c.checked) c.click(); });
  await page.click('#trainBtn');
  await expect(page.locator('#metricsTable tbody tr').first()).toBeVisible({ timeout: 60_000 });
}
async function predict(page, file) {
  await page.evaluate(() => { window.LocalRegressionApp.state.predictionOutput = []; });
  await page.setInputFiles('#predictionFile', file);
  await expect.poll(() => page.evaluate(() => window.LocalRegressionApp.state.predictionOutput.length)).toBeGreaterThan(0);
  return page.evaluate(() => { const a = window.LocalRegressionApp.state.predictionApplicability; return a.filter(x => x.newCombination).length / a.length; });
}

test.describe('Combination check (opt-in)', () => {
  test('is off by default: nothing is stored, and stage 6 says the check is off', async ({ page }) => {
    await ready(page);
    await expect(page.locator('#storeCombinationReference')).not.toBeChecked();
    await expect(page.locator('#combinationNotice')).toContainText('anyone you share those files with can read these training rows');
    await trainChf(page, false);
    expect(await page.evaluate(() => window.LocalRegressionApp.state.artifact.combinationReference)).toBeNull();
    await predict(page, EX('chf_unseen_lab_kim2000.csv'));
    await expect(page.locator('#predictionApplicabilitySummary')).toContainText('Combination check: off for this model');
  });

  test('when on, flags most rows of a laboratory with new combinations, and few of the data it knows', async ({ page }) => {
    test.setTimeout(180_000);
    await ready(page);
    await trainChf(page, true);
    const ref = await page.evaluate(() => { const a = window.LocalRegressionApp.state.artifact, r = a.combinationReference; return { rows: r.rows.length, training: a.splitSummary.training, features: r.features, log: r.log, calibration: r.calibration }; });
    expect(ref.rows).toBeLessThanOrEqual(ref.training);        // all distinct training rows (cap 2,000)
    expect(ref.rows).toBeGreaterThan(ref.training - 20);
    expect(ref.features).not.toContain('source');
    expect(ref.log).toEqual([true, true, true, true, false]);   // positive inputs on a log scale; quality can be negative
    expect(ref.calibration).toMatch(/leave-one-out within/);
    // Kim 2000: every input inside the training ranges, yet ~90% of rows are new combinations.
    expect(await predict(page, EX('chf_unseen_lab_kim2000.csv'))).toBeGreaterThan(0.8);
    await expect(page.locator('#predictionApplicabilitySummary')).toContainText('are new combinations of conditions');
    // False alarms measured where they matter: the held-out test rows (expected ≈5%).
    const falseAlarms = await page.evaluate(() => {
      const a = window.LocalRegressionApp.state.artifact, rows = a.diagnosticData.test.map(d => d.features);
      const r = window.LRSValidation.assessApplicability(rows, a.preprocessor, a.combinationReference);
      return r.filter(x => x.newCombination).length / r.length;
    });
    expect(falseAlarms).toBeLessThan(0.12);

    // The privacy statement depends on this: the downloaded model really contains the rows…
    await page.evaluate(() => window.EMSProjectShell.goToPanel('step-diagnostics'));
    const [dl] = await Promise.all([page.waitForEvent('download'), page.evaluate(() => document.getElementById('downloadModelBtn').click())]);
    const saved = path.join(test.info().outputDir, 'model.mlmodel.json');
    await dl.saveAs(saved);
    const model = JSON.parse(fs.readFileSync(saved, 'utf8'));
    expect(model.combinationReference.rows.length).toBe(ref.rows);
    // …and the check still works after reopening the file in a fresh page.
    await ready(page);
    await page.setInputFiles('#modelFile', saved);
    await expect.poll(() => page.evaluate(() => !!(window.LocalRegressionApp.state.artifact && window.LocalRegressionApp.state.artifact.combinationReference))).toBe(true);
    await expect(page.locator('#storeCombinationReference')).toBeChecked();
    expect(await predict(page, EX('chf_unseen_lab_kim2000.csv'))).toBeGreaterThan(0.8);
  });

  test('works with a laboratory-grouped split (calibrated on training rows, not on validation rows)', async ({ page }) => {
    await ready(page);
    const r = await page.evaluate(async () => {
      const ML = window.MLCore, V = window.LRSValidation, parse = t => window.CSVEngine.parse(t, { header: true, skipEmptyLines: true }).data;
      const rows = parse(await (await fetch('./examples/chf_sample.csv')).text()), kim = parse(await (await fetch('./examples/chf_unseen_lab_kim2000.csv')).text());
      const labs = [...new Set(rows.map(x => x.source))].sort(), order = ML.shuffle(labs.slice(), ML.mulberry32(1)), val = [], test = []; let nv = 0, nt = 0;
      for (const l of order) { const c = rows.filter(x => x.source === l).length; if (nt < 375) { test.push(l); nt += c; } else if (nv < 375) { val.push(l); nv += c; } }
      const split = ML.splitRows(rows, 'chf_kw_m2', { strategy: 'source', sourceColumn: 'source', validationValues: val, testValues: test, seed: 1 });
      const feats = ['tube_diameter_m', 'heated_length_m', 'pressure_kpa', 'mass_flux_kg_m2_s', 'outlet_quality'];
      const tr = split.training.map(e => e.row), va = split.validation.map(e => e.row);
      const pre = ML.fitPreprocessor(tr, feats, { numericScaling: 'standard', numericMissing: 'mean', categoricalEncoding: 'onehot', categoricalMissing: 'mode' }, ML.inferColumns(rows, Object.keys(rows[0])));
      const ref = V.buildCombinationReference(tr, va, pre, 42), a = V.assessApplicability(kim, pre, ref);
      return { calibration: ref.calibration, kim: a.filter(x => x.newCombination).length / a.length };
    });
    expect(r.calibration).toMatch(/leave-one-out within/);
    expect(r.kim).toBeGreaterThan(0.85);   // with validation calibration this fell to 20–60%
  });

  test('repeated conditions do not drive the threshold to zero, and an unusable request says why', async ({ page }) => {
    await ready(page);
    const r = await page.evaluate(() => {
      const ML = window.MLCore, V = window.LRSValidation, X = [];
      for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) for (let k = 0; k < 4; k++) X.push({ a: String(a), b: String(b), y: String(a + b) });
      const cfg = { numericScaling: 'standard', numericMissing: 'mean', categoricalEncoding: 'onehot', categoricalMissing: 'mode' };
      const pre = ML.fitPreprocessor(X, ['a', 'b'], cfg, ML.inferColumns(X, ['a', 'b', 'y']));
      const ref = V.buildCombinationReference(X, [], pre, 1);
      const small = V.buildCombinationReference(X.slice(0, 10), [], pre, 1);
      // Repeats measured with tiny differences (1e-6 relative) count as the same condition.
      const J = X.map((x, i) => ({ ...x, a: String(Number(x.a) * (1 + 1e-6 * (i % 4))), b: String(Number(x.b) * (1 - 1e-6 * (i % 3))) }));
      const jittered = V.buildCombinationReference(J, [], ML.fitPreprocessor(J, ['a', 'b'], cfg, ML.inferColumns(J, ['a', 'b', 'y'])), 1);
      return { jitteredRows: jittered.rows.length, jitteredThreshold: jittered.threshold, distinct: ref.rows.length, threshold: ref.threshold, nearFlagged: V.assessApplicability([{ a: '2.3', b: '3.1' }], pre, ref)[0].newCombination, small };
    });
    expect(r.distinct).toBe(36);
    expect(r.jitteredRows).toBe(36);
    expect(r.jitteredThreshold).toBeGreaterThan(0.1);   // was ~1e-6: nearly every new row flagged
    expect(r.threshold).toBeGreaterThan(0.1);
    expect(r.nearFlagged).toBe(false);
    expect(r.small.unavailable).toMatch(/at least 20/);
    expect(r.small.rows).toBeUndefined();   // nothing stored when unavailable
  });
});
