# Audit remediation (2026-11-29)

Tracking record for the corrective work that followed the independent audit of release 2026.11.0
(WORKPLAN §8, 2026-11-29). It maps each finding to its fix and to the evidence that the fix works.
**No release until every material finding (MAJOR or above) is resolved and independently accepted (E).**
**Released as 2026.11.1 on 2026-11-29**, after the final acceptance review.

Evidence classes: **R** independently reproduced · **S** verified by source inspection ·
**M** reviewer-reported measurement not yet reproduced · **U** unresolved uncertainty.

Status: **open** · **fixed** (fix and regression test merged or in an open PR) · **accepted** (passed the E review) · **limitation** (disclosed, not fixed).

**Final state (2026-11-29):** every finding below marked *accepted* passed the final independent acceptance review (both parts ACCEPT WITH LIMITATIONS); the remaining limitations are listed at the end.

## Review log

| Date | Scope | Reviewer | Verdict |
|---|---|---|---|
| 2026-11-29 | Workstream A (PR #17), round 1 | independent reviewer | REJECT: A5 wording incomplete (MAJOR); signer name spoofable, one vacuous test assertion, translations (MINOR) |
| 2026-11-29 | Workstream A, round 2 (targeted re-check) | same reviewer | **ACCEPT WITH LIMITATIONS**: findings resolved; translations recorded as limitation A12; the reviewer could not run Playwright (tool guard), so test results are the implementer's |
| 2026-11-29 | Workstream B (PR #18) | independent reviewer | **ACCEPT WITH LIMITATIONS**: no CRITICAL or MAJOR; core results reproduced independently (GP NLL and predictive SD equal to scikit-learn to 1e-6; conformal coverage over 40 splits 0.962–0.968; quantile within 1.0001 of the LP optimum on 5 datasets; 2026.11.0 models load and predict). Seven MINOR findings fixed: quantile stopping rule (false non-convergence warning), ridge fallback with few validation rows and consistent "uncalibrated" labels, survey explanation corrected, stale tree card, old polynomial models flagged, GP search yields and can be cancelled. Disclosed: validation rows serve tuning and calibration |
| 2026-11-29 | Workstream C (PR #19) | independent reviewer | **ACCEPT WITH LIMITATIONS**: data byte-reproducible, no overlap or near-duplicates (closest unseen row 3.6% away in log inputs), domain claims true against the full pool, CV correct without leakage. Six wording findings fixed: the unseen-laboratory error rests mainly on Kim 2000 (shown per laboratory, with each laboratory's outside share); laboratory folds also remove covered conditions; "CHF levels differ"; laboratory counts from the data; R² card qualified for real data; why the app's outside share is lower than the documented ≥85% |
| 2026-11-29 | Final acceptance, part 1 (scientific and statistical) | independent reviewer | **ACCEPT WITH LIMITATIONS**: no CRITICAL or MAJOR; intervals vs NumPy/SciPy (1.1e-13), GP coverage 0.951 and noise estimation, conformal rank and coverage (400 repeats), quantile vs LP (1.000000), CHF independence and domain shares, random-vs-laboratory CV direction all reproduced. Three MINOR wording findings fixed (linear regression gives prediction, not confidence, intervals; guide qualifies the domain claim; old GP miscalibrated in both directions) and the CHANGELOG states the conditions of coverage |
| 2026-11-29 | Final acceptance, part 2 (privacy, security, trust, docs, release) | independent reviewer | **REJECT** on two MAJOR findings (E1 fork-PR deploy path introduced by D5; E2 recovery consent wording) plus two MINOR; links 0 broken, SBOM hashes match, trust model reproduced with real ECDSA keys. Fixed; targeted re-check requested |
| 2026-11-29 | Final acceptance, part 2, round 2 (targeted re-check) | same reviewer | **ACCEPT WITH LIMITATIONS**: E1–E4 resolved (workflow condition syntax and logic checked; consent wording matches PRIVACY.md and the code's save points); no open CRITICAL or MAJOR. Full suite on e5f0056: 209 passed, 2 skipped; Python OK |

## Findings

| ID | Severity | Finding | Evidence class (audit) | Workstream | Status | Fix and test |
|---|---|---|---|---|---|---|
| A1 | MAJOR | Default site loaded Papa Parse and Plotly from jsDelivr without integrity checks, contrary to PRIVACY.md; default path untested | R | A | accepted | CDN code removed (`js/bootstrap.js`), CSP same-site only; `tests/trust.spec.js` A1 opens the default address and fails on any off-site request |
| A2 | MAJOR | Recovery snapshot saved automatically, including per-row data; guide said nothing is stored | R | A | accepted | Opt-in (`js/recovery-core.js`), off deletes the copy, 2026.11.0 copies announced; `trust.spec.js` A2 |
| A3 | MAJOR | PRIVACY, SECURITY, THREAT_MODEL and the security help page described editions, launchers and hybrid mode that do not exist | S | A | accepted | Rewritten for the single static build; help page regenerated from the Markdown |
| A4 | MAJOR (new, found in A) | "The original CSV is not included" was misleading: project files and recovery copies hold every row's values for the selected inputs and target | S | A | accepted | Wording corrected in the app, PRIVACY.md, guide and reports; behaviour kept (result plots need it) |
| A5 | MINOR → MAJOR for keyed deployments | Approved package accepted after its signature was removed, even with trusted keys configured; "SHA-256 verified" implied tamper protection | R | A | accepted | Signature mandatory when keys are configured; checksum labelled corruption detection in the app, guides and exports (`integrity_verified` column replaced by `checksum_matched` and `signature_verified`); signer shown by pinned key ID (the signer name is not covered by the signature); trust table in SECURITY.md; `trust.spec.js` A3 (stripped, unsigned, edited-after-signing rejected; edited-and-resealed accepted without keys, labelled honestly; label checked through the interface). A-review round 1 found the wording incomplete; fixed |
| A6 | MINOR | Worker script, its imports and `vendor/` files not cache-busted | R | A | accepted | `?v=` carried to worker, its imports and vendor files; `trust.spec.js` A1 |
| A7 | MINOR | Stale `1.0.11` version in `security-core.js`, `recovery-core.js` and two help pages | S | A | accepted | Read from `js/build-config.js`; help pages carry `data-doc-version` |
| A8 | — | Malicious CSV content (XSS) | S (sound) | A | accepted (test added) | `trust.spec.js` A4: HTML in headers, categories and file name is shown as text |
| A9 | MINOR | SBOM and licence notices incomplete (CSV Lite licence, Plotly MIT text, Papa Parse) | S | A | accepted | SBOM v3 with hashes and purl; full Plotly MIT text in THIRD_PARTY_NOTICES.md |
| A10 | MINOR | Recovery summary always reported 0 fitted models | R | A | accepted | `countArtifacts` in `js/recovery-core.js`; `trust.spec.js` A2 |
| A11 | MAJOR (new, inherited) | Loading **any** approved package through the interface failed ("lifecycleStatus is not defined", present since the inherited code), so prediction-only mode never worked | R | A | accepted | Defined in `renderApprovedPackageSummary`; `trust.spec.js` A3 loads a package and predicts with it |
| A12 | MINOR | New privacy and recovery strings are English-only in the translated workspace | S | A | limitation | Not machine-translated, per the D6 decision (no unreviewed translations); English shown |
| B1 | MAJOR | Polynomial model fails with tuning or cross-validation | R | B | accepted | Root cause: ml-core tune/CV called its private trainModel; now the public MLCore functions. `statistics.spec.js` B1 (API and Project-mode UI with grid tuning + CV) |
| B2 | MAJOR | Linear-model prediction intervals use the normal quantile instead of Student-t (polynomial and linear regression) | R (coverage 0.885 at df 4) | B | accepted | Student-t on n − rank df (`MLCore.studentTQuantile`, agrees with SciPy to 1e-10); coverage 0.946–0.953 at n = 6–40 (4,000 Monte Carlo repeats each); intervals match NumPy/SciPy to 1e-13. `statistics.spec.js` B2 |
| B3 | MAJOR | Rank deficiency / aliased polynomial terms not detected (zero-width intervals) | R | B | accepted | Householder QR with R lm() aliasing rule; aliased terms dropped and refitted; `statistics.spec.js` B3 (3×3 factorial: x³, y³ dropped, width > 0) |
| B4 | MAJOR | Neural-network cross-validation early-stops on the held-out fold | R (20/20 held-out rows used) | B | accepted | Inner validation split of the training fold (0 rows overlap); `statistics.spec.js` B4 |
| B5 | MAJOR | Gaussian-process default intervals badly under-cover (reported 1–15% for nominal 95%) | R (0.15/0.04/0.01) | B | accepted | Root cause: amplitude and noise never estimated (fixed raw-unit defaults, 8-step random walk, RMSE tuning cannot identify scale). Profiled maximum marginal likelihood, target standardised: 0.94/0.95/0.93, matching scikit-learn replicate by replicate; scale-equivariant; synthetic n=200 coverage 0.941. Limitation: plug-in under-coverage at n ≈ 50 (0.89, same as scikit-learn). `statistics.spec.js` B5 |
| B6 | — | Quantile, elastic-net and Huber correctness (audit coverage gap) | investigated | B | accepted (see B7–B10) | Explorer report 2026-11-29: elastic-net and Huber coefficients match scikit-learn |
| B7 | CRITICAL (new) | Linear quantile regression does not converge (subgradient, tiny steps): the "conditional" band is roughly the overall spread of the target; tail pinball loss 2–30× optimal | R | B | accepted | Hunter–Lange MM algorithm: pinball loss equal to the LP optimum (ratio 1.000000) at τ = 0.025/0.5/0.975; `statistics.spec.js` B7 |
| B8 | MAJOR (new) | Huber interval uses the non-robust SD of training residuals: far too wide with outliers, under-covers contaminated data | M | B | accepted | Split-conformal on validation rows; fallback uses the robust scale; `statistics.spec.js` B8/B9 |
| B9 | MAJOR (new) | Elastic-net interval uses in-sample residual SD without a degrees-of-freedom correction: 23–52% coverage at n=40, p=30 | M | B | accepted | Split-conformal on validation rows; fallback has a df correction; `statistics.spec.js` B8/B9 |
| B11 | MAJOR (new, survey) | Coverage survey (12 models × 4 datasets, app defaults): tree 0.67–0.79, gradient boosting 0.81–0.85, kNN 0.84–0.93 (too narrow); ANN 0.99–1.00 (too wide) | R | B | accepted | Split-conformal calibration for ridge, elastic net, Huber, tree, forest, boosting, kNN, ANN; labelled "uncalibrated" when validation rows are too few. Survey before/after in this file |
| B10 | MINOR (new) | Elastic-net, Huber and quantile non-convergence is silent; tolerances absolute in target units | M | B | accepted | The app warns when an iterative fit stops at its iteration limit; elastic-net and Huber tolerances are relative to the target SD; the quantile fit stops on relative loss change |
| C1 | MAJOR | CHF lesson calls a random-split score "a strong fit" that "generalises"; laboratory-held-out R² is much lower | R | C | accepted | Explore lesson 6 stage 4: same-rows 5-fold CV, random vs laboratory folds (forest: median relative error 15% → 17%, RMSE 481 → 565 kW/m²), plus three unseen laboratories (30%; Kim 2000 96%); "what it measures / does not measure" for each; generic test-error texts qualified. Same-rows design chosen after a single grouped split proved too noisy to teach from (gave the opposite sign). `explore.spec.js` L6 |
| C2 | MAJOR | CHF "out-of-domain" files are contained in the full file and partly in the training sample, and are inside its ranges | R | C | accepted | The source's own splits exclude these three laboratories (held-out sources, no domain definition). Removed from `chf_full`/`chf_sample`; renamed `chf_unseen_lab_*`; 142 exact duplicates removed; explicit joint-domain definition (nearest-neighbour distance in standardised log inputs beyond the training 95th percentile: 90–100% of their rows; every input inside the training ranges). `test_chf_dataset.py`: no shared rows or laboratories, no duplicates, domain claim |
| C3 | MINOR (new) | Applicability summary said "Outside observed domain" for a per-input range check | S | C | accepted | Relabelled "Outside the training ranges"; the summary and validation guide explain that a row inside every range can still be new; joint-distance check later added as an opt-in setting (WORKPLAN §8, 2026-11-29) |
| D1 | MINOR | Home and upload area said 50,000 rows; decision is 25,000 | S | D | fixed (in A) | `index.html`, `js/i18n.js` |
| D2 | MINOR | Help pages cite five guides that do not exist; troubleshooting advises a launcher | S | D | accepted | User guide, approval and validation pages fixed in A; model options page in D |
| D3 | MINOR | Model options page: 12 dead anchors, no polynomial entry, "v1.0.11" | S | D | accepted | Page brought in line with the app: 0 dead links (13 before), polynomial section, interval methods, GP and quantile settings |
| D4 | MINOR | Contributor documents (WORKPLAN §2, ROADMAP, CONTRIBUTING, PROJECT_STATUS) present stale status as current | S | D | accepted | WORKPLAN §2 rewritten; ROADMAP and CONTRIBUTING point to it; historical banners on ten point-in-time documents; new `docs/README.md` index |
| D5 | MINOR | Pages deploys untested commits; CI on Node 18 (end of life) | S | D | accepted | Pages runs on successful completion of the tests workflow on main and deploys the tested commit; CI on Node 22. To be confirmed on the first run after merge |
| D6 | MINOR | Missing tests: save-and-reopen round trip, older saved-file compatibility | S | D | accepted | `tests/compatibility.spec.js` with fixtures written by release 2026.11.0 (project, polynomial and GP models): same point predictions; round trip bit-identical. Intervals of GP, quantile and polynomial models saved by 2026.11.0 are labelled for retraining |
| D7 | MINOR | Pipe dataset docs claim a laminar–turbulent "kink" the data never reaches | S | D | accepted | examples/README.md and EXPLORE_MODE.md corrected (every row turbulent, Re ≈ 7,700–1.8 million) |
| D8 | OBSERVATION → MINOR | Feature list counts unique values from a sample (e.g. "15 unique" for 60 sources) | R | D | accepted | Root cause: profiling read only the first 5,000 rows (unique and missing counts, even inferred types). Now every row is profiled (0.6 s for 23,000 rows); chf_full shows 57 laboratories |

| E1 | MAJOR (final review, new) | The test-gated Pages workflow (D5) matched `workflow_run` by branch name only, so a fork pull request from a branch named `main` with passing tests could have deployed the fork's commit | S | D | accepted | Job condition also requires the run to be a push to `main` in this repository |
| E2 | MAJOR (final review) | Recovery consent text (dialog, privacy dialog, summary, earlier-version notice) said only "some models contain training rows"; every snapshot holds all rows' input and target values | R (fixture: 120/120 rows) | D | accepted | Wording now matches PRIVACY.md and the Save-project note, and lists when the copy is saved |
| E3 | MINOR (final review) | Model files of calibrated models hold sorted validation-error sizes, not listed in the privacy table | S | D | accepted | PRIVACY.md, guide §8 and the security help page updated |
| E4 | MINOR (final review) | Release checklist omitted help.css?v= and help-page links; "defined once" overstated | S | D | accepted | docs/DEVELOPMENT.md "Releasing" corrected |
| D9 | MINOR (coverage gap) | Narrow screens untested | R | D | accepted | Supported platforms stated (desktop/laptop; phones best effort); Learn page scrolled sideways at 390 px (fixed); `tests/narrow.spec.js` checks every mode at 390 and 768 px |

## Evidence: prediction-interval coverage survey (B11)

Test-set coverage of nominal 95% intervals through the real Project-mode pipeline, default settings,
70/15/15 split, seeds 42 and 7 pooled (200 test rows per cell; CHF 1,000). Binomial 95% range for
200 rows: 0.92–0.98. Harness: a Playwright script selecting each model, training, and reading
`state.artifact.evaluation.test` (kept out of the suite for run time).

| Model | Method after | Pipe | Steel | Cooling | Orifice | CHF | Before (main, 4 datasets) |
|---|---|---|---|---|---|---|---|
| linear | analytical, Student-t | 0.96 | 0.95 | 0.95 | 0.96 | 0.96 | 0.95–0.96 |
| polynomial | analytical, Student-t | 0.94 | 0.96 | 0.93 | 0.94 | 0.94 | 0.93–0.96 |
| ridge | split-conformal | 0.94 | 0.92 | 0.95 | 0.94 | 0.95 | 0.96–0.97 |
| elastic net | split-conformal | 0.94 | 0.92 | 0.95 | 0.94 | 0.95 | 0.95–0.96 |
| Huber | split-conformal | 0.94 | 0.92 | 0.95 | 0.94 | 0.95 | 0.94–0.95 |
| tree | split-conformal | 0.90 | 0.94 | 0.94 | 0.95 | 0.93 | **0.67–0.79** |
| forest | split-conformal | 0.93 | 0.94 | 0.94 | 0.94 | 0.94 | 0.91–0.98 |
| gradient boosting | split-conformal | 0.88 | 0.94 | 0.91 | 0.94 | 0.94 | **0.81–0.85** |
| kNN | split-conformal | 0.94 | 0.92 | 0.94 | 0.94 | 0.94 | **0.84–0.93** |
| quantile | fitted quantiles (exact) | 0.95 | 0.95 | 0.96 | 0.94 | 0.94 | 0.96–0.98 |
| GP | native, marginal likelihood | 0.95 | 0.95 | 0.94 | 0.94 | 0.94 | **0.01–0.18** (pipe, steel, cooling) and **1.00** (orifice): wrong in both directions |
| ANN | split-conformal | 0.94 | 0.94 | 0.95 | 0.93 | 0.94 | **0.99–1.00** (too wide) |

The lowest cells (boosting 0.88 and tree 0.90 on pipe) lie about 2–3 standard deviations below 0.95.
They are calibration noise: each cell rests on two seeds with 75 validation rows each (per-draw coverage
SD ≈ 0.025). The independent B review repeated it over 40 random 350/75/75 splits of the pipe data and
found boosting 0.962, tree 0.968 and kNN 0.964 against the expected 0.961. (Gradient boosting does not
early-stop on the validation rows; it uses them only for its training history.)

## Remaining limitations (disclosed, accepted)

- Split-conformal intervals have constant width and are calibrated on validation rows that tuning (and, for the
  neural network, early stopping) also uses; their coverage guarantee is marginal and approximate.
- Gaussian-process intervals tend to be too narrow below about 100 training rows (plug-in hyperparameters; same in
  scikit-learn). Linear-quantile intervals have no finite-sample guarantee.
- The range check cannot see new combinations of conditions; the opt-in combination check (added after the audit,
  WORKPLAN §8, 2026-11-29) can, at the cost of storing training rows in the model.
- A manual (`workflow_dispatch`) Pages deploy publishes the chosen ref without running the tests.
- Repository environment protection and fork-workflow settings were not inspected by the reviewers.
- New privacy and recovery strings are English-only in translated views (A12).
- Tests run in Chromium only (WORKPLAN D4); training runs on the main thread (D3b).
- Reviewers could not run Playwright themselves (tool guard); test results are the implementer's logs, and the
  reviewers reproduced the core statistical and data results independently in Node and Python.
