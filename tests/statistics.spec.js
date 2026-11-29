// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 UK Research and Innovation (UKRI)
//
// Workstream B of the 2026-11-29 audit remediation (docs/AUDIT_REMEDIATION.md): statistical
// correctness. Each test reproduces a failure found in the audit and checks the corrected
// calculation against a trusted reference (SciPy, NumPy, scikit-learn values computed once and
// embedded here) or against a statistically meaningful criterion (coverage within a binomial
// range, not "exactly 95%").

const { test, expect } = require('@playwright/test');
const path = require('path');

async function ready(page) {
  await page.goto('/?localOnly=1');
  await page.waitForFunction(() => !!(window.MLCore && window.LocalRegressionApp && window.EMSProjectShell));
}

// Reference values: scipy.stats.t.ppf(p, df).
const T_PPF = [[0.975, 1, 12.706204736174694], [0.975, 2, 4.302652729749462], [0.975, 4, 2.7764451051977934],
  [0.975, 9, 2.262157162798205], [0.95, 30, 1.697260886593957], [0.995, 5, 4.032142983555228], [0.9, 120, 1.288646233656378]];

// Reference: numpy.linalg.lstsq + the textbook prediction interval with scipy t quantiles.
const OLS = {
  X: [[0.1,1.2],[0.5,0.3],[0.9,2.2],[1.4,1.1],[1.8,0.4],[2.3,1.9],[2.7,2.8],[3.1,0.9],[3.6,1.5],[4.0,2.4]],
  y: [1.3,1.9,3.8,3.2,3.0,5.6,6.9,4.6,6.1,7.9],
  Xnew: [[2.0,1.0],[4.5,3.0]],
  rank: 3, df: 7, pred: [3.844259827595, 9.060072403857],
  lower: [2.84475539498, 7.866236659431], upper: [4.84376426021, 10.253908148283]
};

test.describe('B2/B3. Linear prediction intervals: Student-t, correct degrees of freedom, aliased terms', () => {
  test('Student-t quantiles agree with SciPy', async ({ page }) => {
    await ready(page);
    const got = await page.evaluate(cases => cases.map(([p, df]) => window.MLCore.studentTQuantile(p, df)), T_PPF);
    T_PPF.forEach(([, , ref], i) => expect(Math.abs(got[i] - ref) / ref).toBeLessThan(1e-8));
  });

  test('least squares and prediction intervals agree with NumPy/SciPy, including an exactly collinear column', async ({ page }) => {
    await ready(page);
    const r = await page.evaluate(async d => {
      const fit = async (X, Xn) => { const m = await window.MLCore.trainModel('linear', X, d.y, {}, 0);
        const pi = window.MLCore.predictWithIntervals(m, Xn, 0.95); return { rank: m.rank, df: m.degreesOfFreedom, pi, aliased: m.aliasedCoefficients }; };
      const col = X => X.map(row => row.concat(2 * row[0] - row[1]));
      return { full: await fit(d.X, d.Xnew), collinear: await fit(col(d.X), col(d.Xnew)) };
    }, OLS);
    for (const fit of [r.full, r.collinear]) {
      expect(fit.rank).toBe(OLS.rank);
      expect(fit.df).toBe(OLS.df);
      fit.pi.prediction.forEach((v, i) => expect(v).toBeCloseTo(OLS.pred[i], 9));
      fit.pi.lower.forEach((v, i) => expect(v).toBeCloseTo(OLS.lower[i], 9));
      fit.pi.upper.forEach((v, i) => expect(v).toBeCloseTo(OLS.upper[i], 9));
    }
    expect(r.collinear.aliased).toEqual([2]);
  });

  test('95% prediction intervals cover about 95% of new observations at the smallest sample sizes', async ({ page }) => {
    await ready(page);
    // n = 6 rows, one input: 4 residual degrees of freedom. The normal quantile gave ~88.5% here.
    const coverage = await page.evaluate(async () => {
      const ML = window.MLCore, rng = ML.mulberry32(2026), R = 1500;
      const g = () => { let u = 0; while (!u) u = rng(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rng()); };
      let hit = 0;
      for (let r = 0; r < R; r++) {
        const X = [], y = []; for (let i = 0; i < 6; i++) { const x = g(); X.push([x]); y.push(1 + x + g()); }
        const xn = g(), yn = 1 + xn + g(), m = await ML.trainModel('linear', X, y, {}, 0), pi = ML.predictWithIntervals(m, [[xn]], 0.95);
        if (yn >= pi.lower[0] && yn <= pi.upper[0]) hit++;
      }
      return hit / R;
    });
    // 99.9% binomial range for p = 0.95 and 1500 trials: 0.931–0.969.
    expect(coverage).toBeGreaterThan(0.931);
    expect(coverage).toBeLessThan(0.969);
  });
});

test.describe('B1/B3. Polynomial response surface', () => {
  test('tuning and cross-validation work (they failed with "Unsupported model type")', async ({ page }) => {
    await ready(page);
    const r = await page.evaluate(async () => {
      const ML = window.MLCore, rng = ML.mulberry32(1), X = [], y = [], rows = [];
      for (let i = 0; i < 60; i++) { const a = rng() * 2 - 1, b = rng() * 2 - 1, t = 1 + 2 * a + 3 * a * a - b + 0.1 * (rng() - 0.5); X.push([a, b]); y.push(t); rows.push({ a, b, t }); }
      const tune = await ML.tuneModel('polynomial', X.slice(0, 40), y.slice(0, 40), X.slice(40), y.slice(40), 'grid', { degree: 2, interactions: true },
        { ranges: { degree: { min: 2, max: 3, step: 1, scale: 'linear', type: 'integer' } } }, 42);
      const cv = await ML.crossValidateRaw(rows, 't', ['a', 'b'], { numericScaling: 'standard', numericMissing: 'mean', categoricalEncoding: 'onehot', categoricalMissing: 'mode' },
        null, 'none', 'polynomial', { degree: 2, interactions: true }, 5, 42);
      return { candidates: tune.candidateCount, rmse: tune.bestValidationRmse, cvR2: cv.average.r2, folds: cv.folds };
    });
    expect(r.candidates).toBe(2);
    expect(r.rmse).toBeLessThan(0.1);
    expect(r.folds).toBe(5);
    expect(r.cvR2).toBeGreaterThan(0.99);
  });

  test('in Project mode, a polynomial trains with grid tuning and cross-validation switched on', async ({ page }) => {
    await ready(page);
    await page.locator('.top-nav [data-nav="project"]').click();
    await page.setInputFiles('#csvFile', path.join(__dirname, '..', 'examples', 'pipe_pressure_drop_sample.csv'));
    await expect(page.locator('#targetColumn option', { hasText: 'pressure_drop_kpa' })).toHaveCount(1);
    await page.evaluate(() => window.EMSProjectShell.goToPanel('step-features'));
    await page.selectOption('#targetColumn', 'pressure_drop_kpa');
    await page.click('#autoFeaturesBtn');
    await page.evaluate(() => window.EMSProjectShell.goToPanel('step-model'));
    await page.evaluate(() => { const r = document.querySelector('#step-model input[name="modelType"][value="polynomial"]'); r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); });
    await page.evaluate(() => { const t = document.getElementById('tuningMode'); t.value = 'grid'; t.dispatchEvent(new Event('change', { bubbles: true })); });
    await page.evaluate(() => window.EMSProjectShell.goToPanel('step-split'));
    await page.evaluate(() => { const c = document.getElementById('enableCV'); if (!c.checked) c.click(); });
    await page.click('#trainBtn');
    await expect(page.locator('#metricsTable tbody tr').first()).toBeVisible({ timeout: 60_000 });
    const cv = await page.evaluate(() => window.LocalRegressionApp.state.artifact.evaluation.crossValidation);
    expect(cv && cv.folds).toBe(5);
    expect(Number.isFinite(cv.average.rmse)).toBe(true);
  });

  test('aliased terms on a three-level design are dropped; intervals keep a sensible width', async ({ page }) => {
    await ready(page);
    const r = await page.evaluate(async () => {
      const ML = window.MLCore, rng = ML.mulberry32(5), X = [], y = [];
      for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) for (let k = 0; k < 3; k++) { X.push([a, b]); y.push(5 + a + 2 * b + a * a + 0.3 * (rng() - 0.5)); }
      const m = await ML.trainModel('polynomial', X, y, { degree: 3, interactions: true }, 0), pi = ML.predictWithIntervals(m, [[0.5, 0.2]], 0.95, true);
      return { aliased: m.aliasedTerms, kept: m.terms.length, width: pi.upper[0] - pi.lower[0], method: pi.method, note: pi.note };
    });
    expect(r.aliased).toEqual([[0, 0, 0], [1, 1, 1]]);   // x³ = x and y³ = y on -1/0/1
    expect(r.kept).toBe(5);
    expect(r.width).toBeGreaterThan(0.1);                // was 0: a "95%" interval of zero width
    expect(r.width).toBeLessThan(2);
    expect(r.note).not.toMatch(/exact/i);
  });
});

test.describe('B3. Polynomial models saved by an earlier version', () => {
  test('their intervals are flagged: duplicated terms were not detected then', async ({ page }) => {
    await ready(page);
    const method = await page.evaluate(async () => {
      const ML = window.MLCore, X = [], y = []; for (let i = 0; i < 40; i++) { const a = (i % 7) / 3 - 1, b = (i % 5) / 2 - 1; X.push([a, b]); y.push(1 + a + b * b); }
      const m = await ML.trainModel('polynomial', X, y, { degree: 2, interactions: true }, 0);
      const old = JSON.parse(JSON.stringify(m)); delete old.aliasedTerms;   // as saved by 2026.11.0
      return ML.predictWithIntervals(old, [[0, 0]], 0.95, true).method;
    });
    expect(method).toMatch(/earlier version/);
  });
});

test.describe('B4. Neural-network cross-validation never early-stops on the held-out fold', () => {
  test('no held-out row is used for early stopping', async ({ page }) => {
    await ready(page);
    const overlaps = await page.evaluate(async () => {
      const ML = window.MLCore, rng = ML.mulberry32(3), rows = [];
      for (let i = 0; i < 60; i++) { const a = rng(), b = rng(); rows.push({ a, b, t: Math.sin(3 * a) + b + 0.1 * rng() }); }
      const seen = [], train = ML.trainModel, predict = ML.predict;
      ML.trainModel = async function (type, X, y, params, ...rest) { if (type === 'ann') seen.push({ val: (params._validationX || []).map(r => r.join(',')), scored: null }); return train.call(this, type, X, y, params, ...rest); };
      ML.predict = function (model, X) { if (model.kind === 'ann' && seen.length) seen[seen.length - 1].scored = X.map(r => r.join(',')); return predict.call(this, model, X); };
      try {
        await ML.crossValidateRaw(rows, 't', ['a', 'b'], { numericScaling: 'standard', numericMissing: 'mean', categoricalEncoding: 'onehot', categoricalMissing: 'mode' },
          null, 'none', 'ann', { hiddenLayers: [8], epochs: 20, patience: 5, batchSize: 16, learningRate: 0.01, optimizer: 'adam' }, 3, 42);
      } finally { ML.trainModel = train; ML.predict = predict; }
      return seen.map(f => ({ validation: f.val.length, overlap: f.scored.filter(r => new Set(f.val).has(r)).length }));
    });
    expect(overlaps).toHaveLength(3);
    for (const fold of overlaps) { expect(fold.validation).toBeGreaterThan(0); expect(fold.overlap).toBe(0); }
  });
});

test.describe('B5. Gaussian-process predictive intervals', () => {
  test('intervals scale with the target and are calibrated on data with known noise', async ({ page }) => {
    test.setTimeout(240_000);
    await ready(page);
    const r = await page.evaluate(async () => {
      const ML = window.MLCore, f = x => Math.sin(3 * x[0]) + x[1] * x[1] - 0.5 * x[2];
      const params = { gpMode: 'exact', kernel: 'rbf', lengthScale: 1, signalVariance: 1, noiseStd: 0.1, jitter: 1e-8, optimizeIterations: 8 };
      let hit = 0, total = 0; const noiseRatio = []; let equivariance = null;
      for (let rep = 0; rep < 4; rep++) {
        const rng = ML.mulberry32(100 + rep), g = () => { let u = 0; while (!u) u = rng(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rng()); };
        const make = m => { const X = [], y = []; for (let i = 0; i < m; i++) { const x = [rng() * 2 - 1, rng() * 2 - 1, rng() * 2 - 1]; X.push(x); y.push(f(x) + 0.3 * g()); } return { X, y }; };
        const tr = make(200), te = make(500), m = await ML.trainModel('gp', tr.X, tr.y, params, 42 + rep), pi = ML.predictWithIntervals(m, te.X, 0.95, true);
        te.y.forEach((v, i) => { total++; if (v >= pi.lower[i] && v <= pi.upper[i]) hit++; });
        noiseRatio.push(m.params.noiseStd * m.yScale / 0.3);
        if (rep === 0) {
          const big = await ML.trainModel('gp', tr.X, tr.y.map(v => 1000 * v), params, 42), pb = ML.predictWithIntervals(big, te.X.slice(0, 20), 0.95, true);
          equivariance = pb.upper.map((u, i) => (u - pb.lower[i]) / (1000 * (pi.upper[i] - pi.lower[i])));
        }
      }
      return { coverage: hit / total, noiseRatio, equivariance };
    });
    // Before the fix: 0.0% at A = 1000 and ~82% at A = 1 (noise under-estimated). Pooled over 2000
    // test points; the plug-in method may under-cover slightly, so allow 0.925–0.965.
    expect(r.coverage).toBeGreaterThan(0.925);
    expect(r.coverage).toBeLessThan(0.965);
    r.noiseRatio.forEach(v => { expect(v).toBeGreaterThan(0.7); expect(v).toBeLessThan(1.4); });
    r.equivariance.forEach(v => expect(v).toBeCloseTo(1, 4));
  });
});

// Reference: sklearn.linear_model.QuantileRegressor(alpha=0, solver='highs'), the exact LP optimum.
const QR = {"X": [[0.0856, -0.6394], [0.2368, 0.4937], [0.8013, 0.5044], [0.5822, 0.134], [0.0941, 0.8422], [0.4331, -0.5884], [0.4791, 0.7018], [0.1597, -0.662], [0.7346, 0.9287], [0.1137, 0.2474], [0.3912, 0.2138], [0.5167, 0.9411], [0.4306, 0.5741], [0.5868, 0.5798], [0.7378, -0.8918], [0.9563, -0.2614], [0.2842, -0.8302], [0.6485, -0.6129], [0.6962, -0.5723], [0.2927, 0.7173], [0.0015, -0.7465], [0.9735, -0.4065], [0.2984, -0.0143], [0.314, 0.6989], [0.8917, 0.9305], [0.5852, 0.4163], [0.4713, -0.5726], [0.7733, 0.09], [0.0303, 0.4119], [0.707, -0.8962], [0.3742, 0.3598], [0.0909, -0.2634], [0.6605, 0.1794], [0.9315, 0.3391], [0.2072, 0.3383], [0.6301, 0.0461], [0.2982, 0.1095], [0.7418, -0.6037], [0.7222, -0.0096], [0.2187, -0.7492], [0.8299, -0.0385], [0.6577, 0.0725], [0.6828, 0.5482], [0.8201, -0.2127], [0.4286, -0.9608], [0.7587, 0.0555], [0.8785, -0.5895], [0.1023, 0.4825], [0.8498, -0.2226], [0.3939, -0.2391], [0.4797, 0.8189], [0.1463, -0.2141], [0.6984, -0.3023], [0.292, -0.304], [0.8711, -0.0385], [0.2754, -0.8134], [0.5618, 0.0935], [0.3997, 0.8429], [0.6129, 0.1258], [0.1966, 0.4878]], "y": [1.6673, 2.4079, 1.0595, 1.1456, 0.9649, 1.7301, 2.7962, 2.4719, 2.504, 1.7726, 1.9851, 4.1052, 2.7241, 3.8349, 0.8741, 2.5542, 0.6812, 3.8417, 3.0074, 1.5587, 0.5521, 3.5391, 1.0324, 1.0802, 3.7324, 4.9681, 1.5318, 1.8658, 0.5631, 0.5337, 2.3154, 1.6054, 2.3855, 3.4407, 1.5978, 2.4307, 0.411, 1.7335, 2.5777, 0.6498, 2.0146, 1.3888, 2.1356, 3.7025, 1.1914, 2.3404, 3.7018, 1.7378, 4.9209, -0.1526, 3.0445, 0.9167, 2.4676, 2.1562, 4.216, 2.1126, 2.3164, 3.5003, 1.9486, 1.4414], "pinball": {"0.05": 0.08722595426310575, "0.5": 0.363215352208553, "0.95": 0.09555374289297087}};

test.describe('B7. Linear quantile regression reaches the exact optimum', () => {
  test('pinball loss equals the linear-programming optimum at the 5%, 50% and 95% quantiles', async ({ page }) => {
    await ready(page);
    const r = await page.evaluate(async d => {
      const ML = window.MLCore, m = await ML.trainModel('quantile', d.X, d.y, { quantile: 0.5, lowerQuantile: 0.05, upperQuantile: 0.95, iterations: 1500, l2: 0 }, 1);
      const pi = ML.predictWithIntervals(m, d.X, 0.9, true), pin = (q, pred) => d.y.reduce((s, v, i) => { const e = v - pred[i]; return s + (e >= 0 ? q * e : (q - 1) * e); }, 0) / d.y.length;
      return { '0.05': pin(0.05, pi.lower), '0.5': pin(0.5, pi.prediction), '0.95': pin(0.95, pi.upper), converged: m.converged };
    }, QR);
    expect(r.converged).toBe(true);
    for (const q of ['0.05', '0.5', '0.95']) expect(r[q] / QR.pinball[q]).toBeLessThan(1.0005);   // was 2–30× the optimum in the tails
  });

  test('a tail quantile follows a steep trend instead of the overall spread', async ({ page }) => {
    await ready(page);
    const slope = await page.evaluate(async () => {
      const ML = window.MLCore, rng = ML.mulberry32(8), X = [], y = [];
      const g = () => { let u = 0; while (!u) u = rng(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rng()); };
      for (let i = 0; i < 400; i++) { const x = rng(); X.push([x]); y.push(10 * x + g()); }
      const m = await ML.trainModel('quantile', X, y, { quantile: 0.5, lowerQuantile: 0.025, upperQuantile: 0.975, l2: 0 }, 1);
      const lo = ML.predictWithIntervals(m, [[0], [1]], 0.95, true).lower;
      return lo[1] - lo[0];
    });
    expect(slope).toBeGreaterThan(9);   // true slope 10; the old optimiser gave 0.71
    expect(slope).toBeLessThan(11);
  });
});

test.describe('B8/B9. Split-conformal intervals for models without an interval theory', () => {
  test('calibrated on validation rows, coverage holds where the old intervals failed', async ({ page }) => {
    test.setTimeout(240_000);
    await ready(page);
    const r = await page.evaluate(async () => {
      const ML = window.MLCore, out = {};
      const scenarios = {
        // Elastic net with nearly as many inputs as rows (old interval: 23–52% coverage).
        elasticnet: { p: 30, nTrain: 40, params: { lambda: 0.01, l1Ratio: 0.5 }, f: x => x.slice(0, 5).reduce((s, v) => s + v, 0) },
        // Huber with 10% gross outliers in all data (old interval: 91% on contaminated rows, 100% on clean ones).
        robust: { p: 3, nTrain: 200, params: { huberDelta: 1.345 }, f: x => 1 + x[0] - 2 * x[1], outliers: true },
        // A single tree and k-nearest neighbours (survey: 67–79% and 84–93%).
        tree: { p: 3, nTrain: 300, params: { maxDepth: 6, minLeaf: 5 }, f: x => Math.sin(3 * x[0]) + x[1] * x[2] },
        knn: { p: 3, nTrain: 300, params: { k: 10, weighting: 'distance', metric: 'euclidean' }, f: x => Math.sin(3 * x[0]) + x[1] * x[2] }
      };
      for (const [type, sc] of Object.entries(scenarios)) {
        let hit = 0, total = 0;
        for (let rep = 0; rep < 5; rep++) {
          const rng = ML.mulberry32(500 + rep), g = () => { let u = 0; while (!u) u = rng(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rng()); };
          const make = m => { const X = [], y = []; for (let i = 0; i < m; i++) { const x = Array.from({ length: sc.p }, () => rng() * 2 - 1); X.push(x);
            y.push(sc.f(x) + (sc.outliers && rng() < 0.1 ? 20 * g() : 0.3 * g())); } return { X, y }; };
          const tr = make(sc.nTrain), va = make(100), te = make(500);
          const model = await ML.trainModel(type, tr.X, tr.y, sc.params, 7 + rep);
          ML.conformalCalibrate(model, va.X, va.y);
          const pi = ML.predictWithIntervals(model, te.X, 0.95, true);
          if (!/conformal/i.test(pi.method)) throw new Error(`${type}: ${pi.method}`);
          te.y.forEach((v, i) => { total++; if (v >= pi.lower[i] && v <= pi.upper[i]) hit++; });
        }
        out[type] = hit / total;
      }
      return out;
    });
    // Expected coverage ⌈101·0.95⌉/101 ≈ 0.95 per draw, pooled over 5 calibration sets × 500 test rows.
    for (const [type, coverage] of Object.entries(r)) {
      expect(coverage, type).toBeGreaterThan(0.925);
      expect(coverage, type).toBeLessThan(0.98);
    }
  });

  test('with too few validation rows for the requested level, the interval says it is uncalibrated', async ({ page }) => {
    await ready(page);
    const method = await page.evaluate(async () => {
      const ML = window.MLCore, X = [], y = []; for (let i = 0; i < 50; i++) { X.push([i / 50]); y.push(i / 50 + 0.1 * Math.sin(i)); }
      const m = await ML.trainModel('tree', X, y, { maxDepth: 3, minLeaf: 3 }, 1);
      ML.conformalCalibrate(m, X.slice(0, 20), y.slice(0, 20));
      return ML.predictWithIntervals(m, [[0.5]], 0.99, true).method;
    });
    expect(method).toMatch(/uncalibrated/);
  });
});
