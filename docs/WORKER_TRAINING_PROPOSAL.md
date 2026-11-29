# D3a — Worker-training proposal

**Status:** Implemented in D3b (2026-11-29) — see "D3b implementation and results" at the end. Original proposal and benchmarks below.
**Scope:** Proposal only. No worker-training implementation or model-algorithm changes are included.

## Decision summary

- **Proceed to D3b, but put the worker boundary at the training *job*, not at `MLCore.trainModel`.** What freezes the tab is the whole Project-mode Train click — preprocessing, the fit, prediction-interval refits, predictions for diagnostics and cross-validation — and at the proposed 10,000-row target that is 3–76 s for every model. The single fit is often a small part of it (table 2).
- **Run every model through the worker**, on one code path, with the existing main-thread path retained as the fallback. A per-model split is not justified by the measurements: even linear regression freezes the tab for about 4 s at 10k rows, and the per-job payload copy (about 2.4 MB at 10k × 30) is negligible against that.
- **k-nearest neighbours is the most urgent case, not a "keep on main thread" case.** Its fit is 1.5 ms, but a default Train click at 10k rows takes 76 s, because every training, validation and test prediction scans the stored rows.
- **Profile the model-independent overhead first** (about 3–4 s at 10k rows for every model). Whatever part of it is rendering — e.g. Plotly drawing every diagnostic point — stays on the main thread and is *not* fixed by a worker; it needs a separate presentation change.
- Do not change model algorithms or remove existing row limits.

## Method

All numbers below come from one machine and one harness, so they are comparable with each other: Intel Core i9-10980XE (3.0 GHz), Linux, headless Chromium 131 via Playwright 1.49.1, fixed seed 42, `?localOnly=1`. Data: 30 uniform features in [−1, 1], target `1.5·x0 − 0.8·x1 + 0.25·x2·x3` plus small noise (see `tests/worker-training-benchmark.spec.js`).

**Absolute times depend heavily on hardware.** The first version of this table was measured on an unrecorded machine roughly 2.5–3× faster per core than this one (e.g. quantile regression at 10k rows: 4.2 s there, 9.9 s here). Classroom and corporate laptops will vary by at least that much. Read the *ratios* between models and between columns; treat the absolute values as indicative only.

Reproduce:

```bash
EMS_TRAINING_BENCHMARK=full     EMS_BENCH_TIMEOUT_MS=600000 npx playwright test tests/worker-training-benchmark.spec.js
EMS_TRAINING_BENCHMARK=pipeline EMS_BENCH_SIZES=1000,10000  npx playwright test tests/worker-training-benchmark.spec.js
```

## Table 1 — single fit (`MLCore.trainModel`), application default parameters

Median of 3 measured runs after a warm-up (1 run at 50k rows), milliseconds. `LIMIT` = an existing model guard rejects that size; guards were not bypassed.

| Model | 1k rows × 30 | 10k rows × 30 | 50k rows × 30 |
|---|---:|---:|---:|
| Linear regression (`linear`) | 7.5 | 42 | 97 |
| Ridge regression (`ridge`) | 7.2 | 37 | 146 |
| Elastic net (`elasticnet`) | 20 | 179 | 376 |
| Huber robust regression (`robust`) | 64 | 296 | 2,176 |
| Decision tree (`tree`) | 79 | 840 | 3,731 |
| Random forest (`forest`) | 871 | 6,140 | 16,772 |
| Gradient-boosted trees (`gboost`) | 2,853 | 24,758 | 174,681 |
| k-nearest neighbours (`knn`) | 0.3 | 1.5 | LIMIT (25,000) |
| Linear quantile regression (`quantile`) | 1,947 | 9,937 | 47,753 |
| Gaussian process (`gp`) | 545 | LIMIT (2,000) | LIMIT (2,000) |
| Neural network (`ann`) | 14,886 | 69,744 | 135,057 |

Notes:

- The first version capped each run at 8 s and recorded `>8s` for forest, gradient boosting and the neural network at 10k rows — exactly the cells that matter at the proposed target size. They are now measured to completion.
- The forest row first used `maxFeatures: 'all'` and 24 thresholds; the application default is `'sqrt'` and 20, about 4× cheaper at 10k rows. The harness now mirrors the real defaults.
- The neural-network row is a worst case: with no validation set, early stopping watches the training loss, which keeps falling, so every run uses all 150 epochs. In the application a validation set is supplied and training usually stops earlier.

## Table 2 — what the user waits for: a default Project-mode Train click

One run per cell, milliseconds, from clicking **Train** to the metrics table appearing: upload already done, default settings (70/15/15 split, prediction intervals on — 30 bootstrap refits for ridge — and cross-validation off). A 10k-row CSV gives about 7,000 training rows.

| Model | 1k-row CSV | 10k-row CSV | Fit alone at 10k (table 1) |
|---|---:|---:|---:|
| `linear` | 1,220 | 4,235 | 42 |
| `ridge` | 1,065 | 4,729 | 37 |
| `elasticnet` | 761 | 3,342 | 179 |
| `robust` | 1,031 | 4,323 | 296 |
| `tree` | 943 | 5,980 | 840 |
| `forest` | 1,341 | 7,230 | 6,140 |
| `gboost` | 2,480 | 19,068 | 24,758 |
| `knn` | 1,601 | **75,798** | 1.5 |
| `quantile` | 2,173 | 8,296 | 9,937 |
| `gp` | 3,521 | LIMIT | LIMIT |
| `ann` | 8,114 | 34,098 | 69,744 |

What this changes:

1. **Every model freezes the tab for seconds at 10k rows.** About 3–4 s of each Train click is model-independent (linear, ridge and elastic net differ little). D3b should profile that first: computation in it (prediction intervals, diagnostics, hashing for the experiment record) can move to the worker; rendering cannot.
2. **kNN is the slowest model in the application at 10k rows**, entirely because of prediction, which the first version did not measure. It must go through the worker, and its progress reporting should cover prediction, not just fitting.
3. **Turning on cross-validation, hyper-parameter search or larger bootstrap counts multiplies the fit cost** (k + 1 fits for k-fold cross-validation; one fit per search trial). These are loops *around* `trainModel`. A worker boundary at `trainModel` would copy the training matrix across once per fit; a job-level boundary copies it once.
4. **For the target-size decision (WORKPLAN §8, question 2):** at 10k rows on this machine a default Train click is about 3–8 s for most models, 19 s for gradient boosting, 34 s for the neural network and 76 s for kNN. A worker makes these waits responsive and cancellable; it does not shorten them. Whether a minute-long kNN run is acceptable in a classroom is a product decision, not a D3b one.

## Cooperative cancellation

**Decision:** Do not attempt to interrupt synchronous JavaScript from the worker message handler. A worker cannot process a `CANCEL` message while it is executing a synchronous loop. For D3b, add cooperative yields only at natural outer-loop boundaries in the models selected for worker execution, then check cancellation immediately after each yield.

Existing trainer patterns already provide some suitable boundaries:

- Forest: between trees; already checks cancellation and yields between trees.
- Gradient boosting: between estimators; already checks cancellation and yields periodically.
- ANN: between epochs; already checks cancellation and yields periodically, but one epoch can still be long.
- GP: between optimisation iterations; matrix factorisation / `fitGPState` itself remains synchronous and may be the longest uninterruptible section.
- Quantile: between iterations; each iteration scans all rows/features, so a large iteration can still block cancellation.
- Tree: recursive tree construction is synchronous and has no useful yield point without a more invasive refactor.
- kNN: yield and check cancellation between blocks of query rows during prediction — that, not fitting, is where its 76 s at 10k rows goes (table 2).
- Linear, ridge, elastic net and robust regression: do not add yield machinery in the first pass; their fits are short, and the remaining wait is the model-independent overhead.

The implementation should avoid rewriting inherited algorithms. First instrument the existing natural boundaries. If one uninterrupted unit remains too long, D3b should make the smallest targeted change to split that unit; otherwise document the residual cancellation latency. Do not promise immediate cancellation.

## Progress reporting

**Decision:** Reuse `worker-client.js`'s existing `PROGRESS` handling; add an optional progress callback to trainer entry points and emit progress at existing outer-loop boundaries. Do not invent a second progress protocol or restructure the trainers.

Suggested hooks:

- Forest: completed trees / configured tree count.
- Gradient boosting: completed estimators / configured estimator count.
- ANN: completed epochs / configured epoch count.
- GP: completed optimisation iterations / configured iteration count.
- Quantile: report each of the three quantile fits and iteration progress within the current fit.
- Tree: no granular progress in the first pass; report start/completion unless the tree implementation is split.
- kNN: prediction progress (query rows completed / total) for training, validation and test predictions.
- Linear, ridge, elastic net and robust regression: start/completion only.
- All models: report the job's stages (preprocessing, fitting, intervals, evaluation) so the long model-independent part is visible too.

Progress messages must be throttled where necessary so reporting does not become a significant part of training cost.

## Payload cost and structured cloning

**Decision:** Send one *training job* per Train click. The main thread reads the form controls (model type, parameters, split, seed, preprocessing, interval and cross-validation settings — about a dozen values that `trainAndEvaluate` in `js/app.js` currently reads inline) and posts them with the raw rows. The worker runs split → preprocess → tune → fit → interval refits → predictions and metrics → cross-validation, unchanged and in the same order, and returns the model artifact plus the evaluation numbers. Rendering, the experiment record and all DOM work stay on the main thread.

To keep results bit-identical and the fallback honest, extract that compute section into one pure function that both the worker and the main-thread fallback call. That is the main refactor in D3b; it moves code without changing what it computes.

Plain arrays, numbers, strings, booleans and plain objects are structured-cloneable; functions, DOM nodes and closures are not. Audit each model artifact before enabling it; do not assume every result is cloneable.

At 10k × 30 the numeric payload is about 2.4 MB (12 MB at 50k × 30) before nested-array overhead. Against multi-second jobs a single copy is very likely negligible, but D3b should measure post-to-start and result-return time separately from compute. Transferable typed arrays are a follow-up only if that measurement says so.

## D3b go/no-go by model

Every model goes through the worker on the same job path; the table records priority and the specific risk for each.

| Model | D3b | Default Train click at 10k | Specific risk |
|---|---|---:|---|
| `knn` | **Go — first** | 76 s | Cost is prediction, not fitting; progress must cover prediction |
| `ann` | **Go — first** | 34 s | Long epochs limit cancellation latency |
| `gboost` | **Go — first** | 19 s | Already yields between estimators |
| `quantile` | Go | 8 s | Large iterations block cancellation |
| `forest` | Go | 7 s | Already yields between trees |
| `tree` | Go | 6 s | Recursive build has no yield point; report start/finish only |
| `linear`, `ridge`, `elasticnet`, `robust` | Go (same path) | 3–5 s | Time is mostly model-independent overhead; profile it |
| `gp` | Go, within its 2,000-row limit | 3.5 s at 1k | Synchronous factorisation cannot be interrupted |

All worker decisions retain graceful fallback to the main-thread path when `Worker` is unavailable or worker setup fails.

## D3b estimate

**Estimate: 8 working days** (the top of the workplan's 5–8 day range). The first version said 6 days for a `trainModel`-level boundary; the measurements move the boundary to the whole job, which adds the extraction of the compute section of `trainAndEvaluate` and coverage of interval refits, prediction and cross-validation.

1. **Day 1:** profile a 10k-row Train click to attribute the ~3–4 s model-independent overhead between computation and rendering. Write the bit-identical comparison test against the current main-thread path (WORKPLAN D3b: test first).
2. **Days 2–3:** extract the compute section of `trainAndEvaluate` into one pure function called on the main thread; the full suite and the bit-identical test must stay green with no worker involved yet.
3. **Day 4:** `TRAIN_JOB` message in `js/lrs-worker.js` (`importScripts` the three core modules), timeout override (the 15 s default in `WorkerClient.request()` is far too short — see table 2), fallback wiring.
4. **Days 5–6:** migrate model by model, one commit each, starting with `knn`, `ann`, `gboost`; progress callbacks and cooperative cancellation at the boundaries described above.
5. **Day 7:** browser tests for progress, cancellation, unavailable-worker fallback and timeout handling; re-run tables 1 and 2.
6. **Day 8:** documentation, regressions, review.

If profiling shows most of the overhead is rendering, fixing that (e.g. downsampling plotted points) is a separate presentation task, not D3b. If GP factorisation or tree construction must be made internally cooperative, add 1–2 days and re-estimate before expanding scope.

## Acceptance criteria for D3a

- [x] Reviewed existing worker client and trainer behaviour.
- [x] Identified existing GP and kNN size limits; no guards bypassed.
- [x] Measured all 33 fit configurations to completion, with application default parameters (table 1).
- [x] Measured the end-to-end default Train click for every model at 1k and 10k rows (table 2).
- [x] Recorded hardware and browser, and how to reproduce.
- [x] Settled cancellation, progress, payload and worker boundary, per-model direction and D3b estimate.

## D3b implementation and results (2026-11-29)

Implemented with the job — not `trainModel` — as the worker boundary. One deviation: all models moved to the worker
in one commit rather than model by model; the gate below, which covers every model and both execution paths, is what
made that safe.

- **Gate first.** `tests/training-gate.spec.js` trains 23 cases (all 12 models with intervals; cross-validation;
  grid, random and Latin-hypercube tuning; GP auto-subset; the ridge bootstrap path; source-grouped and time-ordered
  splits; a log target transform; the combination check; categorical inputs) and compares every metric, prediction,
  interval bound, tuning trial and data-quality finding with a baseline recorded from the pre-refactor commit
  (af94820), with non-finite numbers kept distinct. Every case runs through the worker and through the main-thread
  fallback: **46/46 bit-identical**.
- **Profiling first** (10k × 30, linear regression, 4.3 s): about half of the model-independent time is rendering
  (Plotly ~1.1 s, DOM updates ~1 s), which a worker cannot remove; the computational part (~0.9 s, mostly the
  data-quality summary) moved into the job.
- **kNN prediction** was dominated by sorting every training row on every query; a running top-k list gives the same
  neighbours in the same order (ties keep training-row order). Train click at 10k rows: **46.4 s → 8.7 s**,
  bit-identical.
- **One pure job function**, `js/training-job.js`, shared by `js/lrs-worker.js` (`TRAIN_JOB`) and the fallback.
  The job copies the raw rows in once and returns plain data.
- **Cancellation**: a CANCEL message stops the job at the trainers' existing yields; if it has not stopped within
  0.8 s (synchronous loops such as kNN prediction or tree building), the page terminates the worker and starts a
  new one, so cancellation takes effect within about a second for every model.
- **Fallback**: worker unavailable, crashed, timed out or data not copyable → the job runs on the main thread with a
  notice. Errors raised by the computation itself (e.g. a model's row limit) are reported, not retried.
  `?trainingWorker=0` or `trainingInWorker:false` in `js/build-config.js` forces the main thread.

### Table 3 — default Project-mode Train click at 10k rows × 30, before and after

Same machine as tables 1–2 (Intel Core i9-10980XE, headless Chromium 131), **one run per cell**: totals vary by
a second or two between runs (see table 4), so read the columns, not single cells. Polynomial and GP were not
measured (GP is limited to 2,000 rows). *Unresponsive* is
the longest time the page took to answer a probe sent every ~50 ms, including the Train click itself.

| Model | Main thread: total | Main thread: longest unresponsive | Worker: total | Worker: longest unresponsive |
|---|---:|---:|---:|---:|
| `linear` | 3.5 s | 3.5 s | 3.0 s | **1.5 s** |
| `ridge` | 3.5 s | 3.5 s | 3.1 s | **1.7 s** |
| `elasticnet` | 2.8 s | 1.6 s | 2.7 s | **1.5 s** |
| `robust` | 3.8 s | 2.9 s | 3.2 s | **1.4 s** |
| `tree` | 5.3 s | 1.4 s | 5.9 s | **1.5 s** |
| `forest` | 5.7 s | 1.3 s | 7.9 s | **1.4 s** |
| `gboost` | 15.0 s | 1.3 s | 19.0 s | **1.8 s** |
| `knn` | 7.2 s | 7.2 s | 7.5 s | **1.2 s** |
| `quantile` | 25.5 s | 1.5 s | 23.8 s | **1.7 s** |
| `ann` | 28.3 s | 2.4 s | 29.5 s | **1.6 s** |

- With the worker, **no model leaves the page unresponsive for more than about 1.8 s**; what remains is drawing the
  results (plots and tables) on the main thread — a presentation task, not D3b.
- In table 3 the forest and gradient-boosting totals look 27–38% slower in the worker. Table 4 separates compute
  from the rest with repeated runs: the forest is in fact *faster* in the worker (the table 3 cell is single-run
  variation); gradient boosting is consistently about 15% slower. Transfer and yields (about 40 × 4 ms) do not
  explain the gradient-boosting difference; the cause is not established.

### Table 4 — compute time and transfer, 10k rows × 30, repeated runs

Compute = time inside `computeTraining`; request = from posting the job to receiving the result (worker only), so
request − compute is the cost of copying the job in and the result out.

| Model | Main thread: compute | Worker: compute | Worker: request | Transfer |
|---|---:|---:|---:|---:|
| `linear` | — | 1.08 s | 1.37 s | 0.29 s |
| `forest` (2 runs) | 4.98 s, 4.74 s | 4.11 s, 4.08 s | 4.44 s, 4.41 s | 0.33 s |
| `gboost` (2 runs) | 15.07 s, 14.85 s | 16.84 s, 17.53 s | 17.18 s, 18.03 s | 0.34–0.50 s |

- Since the review, the timing is recorded on every run (`state.lastTrainingTiming`).
- Tests: `tests/worker-training.spec.js` — the page answers within 1 s during a 10k-row kNN job in the worker (and
  is blocked for over 1.5 s on the main thread), progress is reported, Cancel stops a job within 3 s and the restarted
  worker trains the next job, the fallback gives the same result without Web Workers and when the worker cannot load
  its scripts, a genuine training error is not retried, and loading another file during training is refused.
- After the independent review (ACCEPT WITH LIMITATIONS, all findings minor): the artifact records the dataset and
  form as captured at the click, loading files is blocked while training runs, a timeout restarts the worker and is
  reported instead of re-running the job on the page, a fresh worker is started after any worker failure, stage
  changes are always reported, late cancel messages are ignored, and kNN treats an invalid k safely.
- Cancellation within about a second applies to the worker; on the main-thread fallback a job stops at its next
  pause, as before D3b.
