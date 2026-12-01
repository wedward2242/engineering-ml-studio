# Changelog

Engineering ML Studio uses calendar versioning, `YYYY.MM.PATCH`: a release is named for the month it ships,
and fixes within the same month increase the last number. Saved-file schema versions are independent of the
release version, so files from earlier releases keep opening. Release process: `docs/DEVELOPMENT.md` → "Releasing".

## Unreleased

### Training in the background (WORKPLAN D3b)
- Training now runs in a background worker: the page stays usable while a model trains, progress is shown, and
  *Cancel* stops any model within about a second. In our measurements (10,000 rows, a fast desktop, one run per
  model) no model left the page unresponsive for more than about 2 seconds — the time to draw the results —
  where before linear regression froze it for 3.5 s and k-nearest neighbours for over 7 s; slower computers take
  longer. Results are bit-identical to before (tests/training-gate.spec.js). If the worker cannot be used the app
  trains on the page, as before, and says so; you cannot load another file while training runs.
- k-nearest neighbours predicts about five times faster (a 10,000-row Train click: 46 s → 9 s), with identical
  results.

### Other free tools

- Learn → *Beyond this tool* now names other free tools (Orange, KNIME, JASP, Weka, jamovi, JAXSR), where each
  runs, and when it is the better choice; the README says how this tool relates to them and claims none of its
  features as new.

## 2026.11.1 — corrections from the 2026-11-29 independent audit

Released 2026-11-29, after the corrections passed an independent final acceptance review (both parts: accepted with
limitations). Finding-by-finding record, evidence and remaining limitations: `docs/AUDIT_REMEDIATION.md`.

### Privacy, security and trust
- The app now loads only its bundled libraries; it makes no request to any other site, and its Content
  Security Policy allows only the same site. (2026.11.0 loaded two libraries from a CDN by default.)
- Local recovery is now opt-in: nothing from your project is kept in the browser unless you switch it on,
  and switching it off deletes the saved copy. A copy saved automatically by 2026.11.0 is announced when
  the app opens, with options to restore or delete it.
- The privacy statement, security policy and threat model now describe this build. They state plainly
  that project files and recovery copies contain each row's values for the inputs and target used.
- Approved packages: the checksum is described as corruption detection, not tamper protection. Where a
  deployment configures trusted signing keys, a valid signature is now required, so a package with its
  signature removed is rejected. Prediction exports report `checksum_matched` and `signature_verified`
  (replacing `integrity_verified`).
- Fixed: loading an approved prediction package failed for every package ("lifecycleStatus is not defined"),
  so prediction-only mode could not be used. The defect was in the inherited code.

### Statistical correctness
Each change is checked against a trusted reference (NumPy/SciPy, scikit-learn) and has a regression test
(`tests/statistics.spec.js`).
- **Prediction intervals now cover what they claim**, on average over new rows that resemble the data the model was
  checked on (see the user guide, Appendix A, "How prediction intervals are calculated", for the conditions and
  limits, e.g. Gaussian-process intervals with fewer than about 100 training rows). Linear and polynomial models use Student-t quantiles
  with the correct degrees of freedom (the normal quantile covered about 88% at 4 degrees of freedom).
  Ridge, elastic net, Huber, decision tree, random forest, gradient boosting, k-nearest neighbours and the
  neural network now calibrate their intervals on the validation rows (split-conformal); before, a single
  tree covered 67–79% for a nominal 95%, gradient boosting 81–85%, k-nearest neighbours 84–93%, and the
  neural network's intervals were too wide.
- **Gaussian process:** the length scale, signal variance and noise are now estimated by maximum marginal
  likelihood. Its 95% intervals were miscalibrated in both directions — covering 1–18% of test rows on three example
  datasets and 100% on a fourth — and now cover 93–96%, matching scikit-learn.
- **Linear quantile regression** is now fitted exactly; its tail quantiles had stopped far from the optimum.
- **Polynomial response surface:** tuning and cross-validation work; terms that duplicate others on the
  training rows are detected and dropped (they gave zero-width intervals).
- **Neural-network cross-validation** no longer uses the held-out fold for early stopping, so its scores are
  no longer optimistic.
- Least squares now uses a QR decomposition, which is more accurate for nearly collinear inputs.

### Critical heat flux lesson and data
- **How far does the accuracy carry?** Explore lesson 6 now compares, for the chosen model, 5-fold cross-validation
  with rows shuffled against folds that keep whole laboratories together (the same 2,500 rows, so every metric is
  comparable), and predictions for three laboratories the model has never seen. Each row says what it measures and
  what it does not. The lesson no longer calls a random-split score evidence that the model "generalises".
- **Genuinely held-out data.** The three laboratories formerly shipped as "out-of-domain" files were also inside the
  full file and partly in the sample. They are now removed from every training file and renamed
  `chf_unseen_lab_*.csv`. "Out of domain" is now defined (joint nearest-neighbour distance) and tested; each of their
  inputs lies inside the training ranges, which the lesson uses to show that inside the ranges is not inside the domain.
  Exact duplicate rows were removed. `chf_full.csv` now has 23,423 rows from 57 laboratories.
- The applicability summary says what it checks: "Outside the training ranges", and that a row inside every range
  can still be a new combination of conditions.
- Explanations of training and test error now say that a test score speaks only for data collected the same way.

### Documentation, compatibility and release controls
- The model options help page matches the app (no broken links; polynomial model; how intervals are calculated).
- Files saved by 2026.11.0 open and predict as before (tested). Intervals from GP, quantile and polynomial models
  saved by 2026.11.0 are labelled with advice to retrain, because those fits were defective.
- Column statistics after upload use every row, not the first 5,000.
- The Learn page no longer scrolls sideways on phones; supported platforms are stated in the user guide.
- The public site is deployed only after the tests pass; CI runs on Node 22.
- Contributor documents: current status in `docs/WORKPLAN.md`, historical documents marked, index in `docs/README.md`.
- *Report issue / Feedback* in the footer now opens this project's GitHub issues.
- **Combination check (opt-in).** A new stage 4 setting, off by default, lets stage 6 flag rows whose combination of
  conditions is new even when every input is inside its range. It keeps a reference sample of up to 2,000 training
  rows inside the model — so in every file that contains the model — and says so where you switch it on.

## 2026.11.0 — first Engineering ML Studio release

The first release under the project's own version. Earlier builds reported the inherited Local Regression
Studio engine version, 1.0.11, which is kept as the engine version.

### Learning (Explore and Learn)
- Explore: a guided four-stage workflow over six lessons — pipe pressure drop, steel yield strength, convective
  cooling, orifice flow, a generic nonlinear signal, and **critical heat flux, the first real measured dataset**
  (U.S. NRC CHF database; CC0-1.0). A progress rail that stays in view; per-example diagrams; shareable links
  (`#explore/steel`); a learning path with a next lesson; an optional "predict before you train" prompt.
- Explanations where results first appear (R², RMSE, MAE, training versus test error), from one shared source; a
  deliberate overfitting demonstration (one decision tree at depths 1–15).
- Learn: two Python notebooks (pipe; steel), "Preparing your own data" with a CSV template, and "Beyond this tool".

### Applying it to your own data (Project)
- Six stages with in-context guidance: click any setting for what it means and what to enter; numbered steps;
  plain-language model cards grouped by family; a data-based starting suggestion; "Which model when?".
- **Polynomial response surface**, a twelfth model: an explainable curved equation with exact prediction intervals.
- **File check after upload**: decimal commas (previously read silently as thousands separators, so "4,9" became
  49), units in values, text in numeric columns, missing-value codes, missing header rows, dates, and model limits.
- Evaluate results grouped in seven sections, results first; a methods and reproducibility summary to copy into a
  report or paper; small-dataset advice; approval and governance tools shown only for operational use.
- A glossary reachable from every mode; Help opens the user guide at the current stage.

### Datasets
- Synthetic, documented, reproducible generators for steel yield strength (Hall–Petch), convective cooling and
  orifice flow, alongside pipe pressure drop; critical heat flux sample, full set and out-of-domain sources.

### Platform and documentation
- The user guide rewritten for the current layout, with a version line and a "Back to Home" button on every page.
- One version, defined in `js/build-config.js`; every first-party script and stylesheet is versioned so browsers
  do not run stale code after an update.
- D3a worker-training proposal, re-measured end to end (`docs/WORKER_TRAINING_PROPOSAL.md`).
- Notice when a non-English language is selected: the guided pages are English-only for now (WORKPLAN D6).

### Known limitations
- Training runs on the browser's main thread: on about 10,000 rows, k-nearest neighbours and the neural network
  can take about a minute with the page unresponsive (WORKPLAN D3b).
- Translation of the guided pages, an accessibility audit and cross-browser testing are planned (WORKPLAN D6, D1, D4).
