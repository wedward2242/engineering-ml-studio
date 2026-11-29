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
    expect(ref.rows).toBe(ref.training);                       // all training rows (cap 2,000)
    expect(ref.features).not.toContain('source');
    expect(ref.log).toEqual([true, true, true, true, false]);   // positive inputs on a log scale; quality can be negative
    expect(ref.calibration).toMatch(/validation rows/);
    // Kim 2000: every input inside the training ranges, yet ~90% of rows are new combinations.
    expect(await predict(page, EX('chf_unseen_lab_kim2000.csv'))).toBeGreaterThan(0.8);
    await expect(page.locator('#predictionApplicabilitySummary')).toContainText('are new combinations of conditions');
    // The 2,500 rows it was trained, calibrated and tested on: few flagged (≈5% of the rows not in training).
    expect(await predict(page, EX('chf_sample.csv'))).toBeLessThan(0.05);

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
});
