// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 UK Research and Innovation (UKRI)
//
// Saved-file compatibility and save-and-reopen round trips (audit D6, 2026-11-29).
// The fixtures in tests/fixtures/saved-2026.11.0 were written by release 2026.11.0.

const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const DIR = path.join(__dirname, 'fixtures', 'saved-2026.11.0');
const CSV = path.join(DIR, 'pipe-120-rows.csv');
const EXPECTED = JSON.parse(fs.readFileSync(path.join(DIR, 'expected-predictions-2026.11.0.json'), 'utf8'));

async function ready(page) {
  await page.addInitScript(() => { window.showSaveFilePicker = undefined; });   // ordinary downloads
  await page.goto('/?localOnly=1');
  await page.waitForFunction(() => !!(window.LocalRegressionApp && window.EMSProjectShell));
  await page.locator('.top-nav [data-nav="project"]').click();
}
async function predict(page) {
  await page.evaluate(() => { window.LocalRegressionApp.state.predictionOutput = []; });
  await page.setInputFiles('#predictionFile', CSV);
  await expect.poll(() => page.evaluate(() => window.LocalRegressionApp.state.predictionOutput.length)).toBeGreaterThan(0);
  return page.evaluate(() => window.LocalRegressionApp.state.predictionOutput.slice(0, 5).map(r => ({ prediction: r.prediction, lower: r.lower_bound, upper: r.upper_bound, method: r.uncertainty_method })));
}
const samePredictions = (got, want) => got.forEach((r, i) => expect(r.prediction).toBeCloseTo(want[i].prediction, 8));

test.describe('D6. Files saved by release 2026.11.0', () => {
  test('a project opens with both experiments and predicts as before', async ({ page }) => {
    await ready(page);
    await page.setInputFiles('#projectFile', path.join(DIR, 'project-2026.11.0.mlproject.json'));
    await expect.poll(() => page.evaluate(() => (window.LocalRegressionApp.state.experiments || []).length)).toBe(2);
    const kinds = await page.evaluate(() => Object.values(window.LocalRegressionApp.state.experimentArtifacts).map(a => a.modelType));
    expect(kinds.sort()).toEqual(['linear', 'ridge']);
    const active = await page.evaluate(() => window.LocalRegressionApp.state.artifact.modelType);
    samePredictions(await predict(page), EXPECTED[active]);
    // Ridge from 2026.11.0 has no validation calibration stored: its interval is labelled uncalibrated.
    if (active === 'ridge') expect((await predict(page))[0].method).toMatch(/uncalibrated/);
    const other = active === 'ridge' ? 'linear' : 'ridge';
    await page.evaluate(t => { const a = Object.values(window.LocalRegressionApp.state.experimentArtifacts).find(x => x.modelType === t); window.LocalRegressionApp.activateExperiment(a.experimentId); }, other);
    const rows = await predict(page);
    samePredictions(rows, EXPECTED[other]);
    if (other === 'linear') {
      // Same point prediction; the interval now uses the Student-t quantile, so it is a little wider.
      rows.forEach((r, i) => expect(r.upper - r.lower).toBeGreaterThan(EXPECTED.linear[i].upper - EXPECTED.linear[i].lower));
    }
  });

  for (const type of ['polynomial', 'gp']) {
    test(`a ${type} model file opens, predicts as before, and its interval is flagged for retraining`, async ({ page }) => {
      await ready(page);
      await page.setInputFiles('#modelFile', path.join(DIR, `${type}-2026.11.0.mlmodel.json`));
      await expect.poll(() => page.evaluate(() => window.LocalRegressionApp.state.artifact && window.LocalRegressionApp.state.artifact.modelType)).toBe(type);
      const rows = await predict(page);
      samePredictions(rows, EXPECTED[type]);
      expect(rows[0].method).toMatch(/saved by an earlier version/);
    });
  }
});

test.describe('D6. Save and reopen in this version', () => {
  test('a project with a calibrated model survives saving and reopening unchanged', async ({ page }) => {
    await ready(page);
    await page.setInputFiles('#csvFile', CSV);
    await expect(page.locator('#targetColumn option', { hasText: 'pressure_drop_kpa' })).toHaveCount(1);
    await page.evaluate(() => window.EMSProjectShell.goToPanel('step-features'));
    await page.selectOption('#targetColumn', 'pressure_drop_kpa');
    await page.click('#autoFeaturesBtn');
    await page.evaluate(() => window.EMSProjectShell.goToPanel('step-model'));
    await page.evaluate(() => { const r = document.querySelector('#step-model input[name="modelType"][value="tree"]'); r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); });
    await page.evaluate(() => window.EMSProjectShell.goToPanel('step-split'));
    await page.click('#trainBtn');
    await expect(page.locator('#metricsTable tbody tr').first()).toBeVisible({ timeout: 60_000 });
    const before = await predict(page);
    expect(before[0].method).toBe('Split-conformal prediction interval');
    const metrics = await page.evaluate(() => window.LocalRegressionApp.state.artifact.evaluation.test.pointMetrics);
    await page.evaluate(() => window.EMSProjectShell.goToPanel('step-diagnostics'));
    const [download] = await Promise.all([page.waitForEvent('download'), page.evaluate(() => document.getElementById('downloadProjectBtn').click())]);
    const saved = path.join(test.info().outputDir, 'roundtrip.mlproject.json');
    await download.saveAs(saved);

    await ready(page);   // a fresh page: nothing kept in memory or storage
    await page.setInputFiles('#projectFile', saved);
    await expect.poll(() => page.evaluate(() => window.LocalRegressionApp.state.artifact && window.LocalRegressionApp.state.artifact.modelType)).toBe('tree');
    expect(await page.evaluate(() => window.LocalRegressionApp.state.artifact.evaluation.test.pointMetrics)).toEqual(metrics);
    const after = await predict(page);
    after.forEach((r, i) => { expect(r.prediction).toBe(before[i].prediction); expect(r.lower).toBe(before[i].lower); expect(r.upper).toBe(before[i].upper); });
    expect(after[0].method).toBe('Split-conformal prediction interval');
  });
});
