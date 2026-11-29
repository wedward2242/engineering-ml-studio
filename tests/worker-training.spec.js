// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 UK Research and Innovation (UKRI)
//
// D3b: training runs in a background worker. The page must stay responsive while it trains, Cancel
// must work, and the app must fall back to the main thread when workers are unavailable — while a
// genuine training error is reported, not silently retried. (Bit-identical results: training-gate.)

const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

// 10,000 rows × 30 inputs (as in the D3a benchmark): kNN takes several seconds to train and predict.
const BIG = path.join(require('os').tmpdir(), 'ems-d3b-10k.csv');
test.beforeAll(() => {
  if (fs.existsSync(BIG)) return;
  let s = 1; const rng = () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
  const lines = [Array.from({ length: 30 }, (_, i) => 'x' + i).concat('y').join(',')];
  for (let r = 0; r < 10000; r++) { const x = Array.from({ length: 30 }, () => rng() * 2 - 1); lines.push(x.map(v => v.toFixed(5)).concat((1.5 * x[0] - 0.8 * x[1] + 0.25 * x[2] * x[3] + 0.05 * (rng() - 0.5)).toFixed(5)).join(',')); }
  fs.writeFileSync(BIG, lines.join('\n'));
});

async function setup(page, url, file, target, model) {
  await page.goto(url);
  await page.waitForFunction(() => !!(window.LocalRegressionApp && window.EMSProjectShell));
  await page.locator('.top-nav [data-nav="project"]').click();
  await page.setInputFiles('#csvFile', file);
  await expect(page.locator('#targetColumn option', { hasText: target }).first()).toBeAttached({ timeout: 60_000 });
  await page.evaluate(() => window.EMSProjectShell.goToPanel('step-features'));
  await page.selectOption('#targetColumn', target);
  await page.click('#autoFeaturesBtn');
  await page.evaluate(t => { const r = document.querySelector(`#step-model input[name="modelType"][value="${t}"]`); r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); }, model);
  await page.evaluate(() => window.EMSProjectShell.goToPanel('step-split'));
}
// Probe the page every ~100 ms until the training result arrives (lastTrainingRunner is set then).
// Returns the slowest answer during the computation and the slowest answer overall.
async function probeWhileTraining(page) {
  let duringCompute = 0, overall = 0;
  for (;;) {
    const t = Date.now();
    const done = await page.evaluate(() => !!window.LocalRegressionApp.state.lastTrainingRunner);
    const ms = Date.now() - t;
    overall = Math.max(overall, ms);
    if (done) break;
    duringCompute = Math.max(duringCompute, ms);
    await page.waitForTimeout(100);
  }
  return { duringCompute, overall };
}

test.describe('D3b: training in a background worker', () => {
  test('the page stays responsive while a long training job runs (and does not on the main thread)', async ({ page }) => {
    test.setTimeout(240_000);
    // The click itself returns only when the page is free again, so it is timed as well.
    await setup(page, '/?localOnly=1', BIG, 'y', 'knn');
    let t = Date.now(); await page.click('#trainBtn'); const workerClick = Date.now() - t;
    const worker = await probeWhileTraining(page);
    await expect(page.locator('#metricsTable tbody tr').first()).toBeVisible({ timeout: 180_000 });
    expect(await page.evaluate(() => window.LocalRegressionApp.state.lastTrainingRunner)).toBe('worker');
    expect(workerClick).toBeLessThan(1000);
    expect(worker.duringCompute).toBeLessThan(1000);

    await setup(page, '/?localOnly=1&trainingWorker=0', BIG, 'y', 'knn');
    t = Date.now(); await page.click('#trainBtn'); const mainClick = Date.now() - t;
    const main = await probeWhileTraining(page);
    await expect(page.locator('#metricsTable tbody tr').first()).toBeVisible({ timeout: 180_000 });
    expect(Math.max(mainClick, main.overall)).toBeGreaterThan(1500);   // the test is sensitive: on the main thread the page is blocked
  });

  test('progress is reported while the worker trains', async ({ page }) => {
    test.setTimeout(180_000);
    await setup(page, '/?localOnly=1', BIG, 'y', 'knn');
    const seen = new Set();
    await page.exposeFunction('reportProgressText', t => seen.add(t));
    await page.evaluate(() => { const el = document.getElementById('trainingStatus'); if (el) new MutationObserver(() => window.reportProgressText(el.textContent)).observe(el, { childList: true, characterData: true, subtree: true }); });
    await page.click('#trainBtn');
    await expect(page.locator('#metricsTable tbody tr').first()).toBeVisible({ timeout: 180_000 });
    expect([...seen].some(t => /Fitting|Calculating|diagnostics/i.test(t))).toBe(true);
  });

  test('Cancel stops a running job promptly and the page can train again', async ({ page }) => {
    test.setTimeout(180_000);
    await setup(page, '/?localOnly=1', BIG, 'y', 'knn');
    await page.click('#trainBtn');
    await page.waitForTimeout(2000);
    const t = Date.now();
    await page.click('#cancelBtn');
    await expect(page.locator('#alertRegion')).toContainText('Training cancelled', { timeout: 5_000 });
    expect(Date.now() - t).toBeLessThan(3_000);
    await expect(page.locator('#trainBtn')).toBeEnabled();
    // The (restarted) worker trains the next job normally.
    await page.evaluate(() => { const r = document.querySelector('#step-model input[name="modelType"][value="linear"]'); r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); });
    await page.click('#trainBtn');
    await expect(page.locator('#metricsTable tbody tr').first()).toBeVisible({ timeout: 60_000 });
    expect(await page.evaluate(() => window.LocalRegressionApp.state.lastTrainingRunner)).toBe('worker');
  });

  test('without Web Workers the app trains on the main thread, with the same result', async ({ page }) => {
    test.setTimeout(120_000);
    const pipe = path.join(__dirname, '..', 'examples', 'pipe_pressure_drop_sample.csv');
    await setup(page, '/?localOnly=1', pipe, 'pressure_drop_kpa', 'forest');
    await page.click('#trainBtn');
    await expect(page.locator('#metricsTable tbody tr').first()).toBeVisible({ timeout: 60_000 });
    const withWorker = await page.evaluate(() => window.LocalRegressionApp.state.artifact.evaluation.test.pointMetrics);
    await page.addInitScript(() => { delete window.Worker; });
    await setup(page, '/?localOnly=1', pipe, 'pressure_drop_kpa', 'forest');
    await page.click('#trainBtn');
    await expect(page.locator('#metricsTable tbody tr').first()).toBeVisible({ timeout: 60_000 });
    expect(await page.evaluate(() => window.LocalRegressionApp.state.lastTrainingRunner)).toBe('main');
    expect(await page.evaluate(() => window.LocalRegressionApp.state.artifact.evaluation.test.pointMetrics)).toEqual(withWorker);
  });

  test('a genuine training error is reported, not retried on the main thread', async ({ page }) => {
    test.setTimeout(60_000);
    // 12 rows cannot support a cubic response surface with interactions on 3 inputs: the model refuses.
    const rows = ['a,b,c,y']; for (let i = 0; i < 12; i++) rows.push(`${i},${(i * 7) % 5},${(i * 3) % 4},${i * 2 + 1}`);
    await page.goto('/?localOnly=1');
    await page.waitForFunction(() => !!(window.LocalRegressionApp && window.EMSProjectShell));
    await page.locator('.top-nav [data-nav="project"]').click();
    await page.setInputFiles('#csvFile', { name: 'tiny.csv', mimeType: 'text/csv', buffer: Buffer.from(rows.join('\n')) });
    await expect(page.locator('#targetColumn option', { hasText: 'y' }).first()).toBeAttached();
    await page.evaluate(() => window.EMSProjectShell.goToPanel('step-features'));
    await page.selectOption('#targetColumn', 'y');
    await page.locator('#featureList input[type="checkbox"]').evaluateAll(boxes => boxes.forEach(b => { if (!b.checked && b.dataset.feature !== 'y') b.click(); }));
    await page.evaluate(() => { const r = document.querySelector('#step-model input[name="modelType"][value="polynomial"]'); r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); });
    await page.evaluate(() => { const d = document.getElementById('polyDegree'); d.value = '3'; d.dispatchEvent(new Event('change', { bubbles: true })); });
    await page.evaluate(() => window.EMSProjectShell.goToPanel('step-split'));
    await page.click('#trainBtn');
    await expect(page.locator('#alertRegion')).toContainText('training rows', { timeout: 30_000 });
    await expect(page.locator('#alertRegion')).not.toContainText('background worker failed');
    expect(await page.evaluate(() => window.LocalRegressionApp.state.lastTrainingRunner)).toBeNull();   // nothing re-ran on the page
  });

  test('if the worker cannot load its scripts, the job runs on the page with a notice', async ({ page }) => {
    test.setTimeout(120_000);
    const pipe = path.join(__dirname, '..', 'examples', 'pipe_pressure_drop_sample.csv');
    await setup(page, '/?localOnly=1', pipe, 'pressure_drop_kpa', 'linear');
    // The page has its scripts already; the worker fetches the engine on its first job — make that fail.
    await page.route('**/js/ml-core.js*', route => route.abort());
    await page.click('#trainBtn');
    await expect(page.locator('#metricsTable tbody tr').first()).toBeVisible({ timeout: 60_000 });
    expect(await page.evaluate(() => window.LocalRegressionApp.state.lastTrainingRunner)).toBe('main');
    await expect(page.locator('#alertRegion')).toContainText('background worker failed');
  });

  test('loading another file while training runs is refused', async ({ page }) => {
    test.setTimeout(180_000);
    await setup(page, '/?localOnly=1', BIG, 'y', 'knn');
    await page.click('#trainBtn');
    await page.waitForTimeout(800);
    await page.setInputFiles('#csvFile', path.join(__dirname, '..', 'examples', 'pipe_pressure_drop_sample.csv'));
    await expect(page.locator('#alertRegion')).toContainText('Training is running');
    await expect(page.locator('#metricsTable tbody tr').first()).toBeVisible({ timeout: 180_000 });
    expect(await page.evaluate(() => window.LocalRegressionApp.state.artifact.dataset.rowCount)).toBe(10000);
  });
});
