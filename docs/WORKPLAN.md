# Work Plan — Engineering ML Studio

> **Audience:** the engineer picking up development of this platform.
> **Status of this document:** proposed plan, written 2026-09-24 against `main` @ `8889274`.
> Priorities are Wei Wang's to confirm; effort figures are estimates, not commitments.

---

## 1. What this platform is for

Engineering ML Studio is a browser-only machine-learning platform for engineers, aimed at
**mechanics, heat transfer and fluids**. It has two distinct aims, and nearly every decision below
traces back to one of them:

1. **A self-learning platform.** An engineer with no ML background should be able to arrive, pick an
   engineering problem they recognise, train a model, and understand the result — in minutes,
   without reading a manual.
2. **A platform for doing real work.** The same engineer should then be able to bring their own
   data and run a small engineering ML project end to end: prepare → train → validate → predict →
   monitor.

A third driver has since been added: the platform will underpin **training courses** — free to
students, paid for industry. That does not change the software's licence (Apache-2.0, see §4), but
it does raise the bar on classroom reliability and shareable, reproducible activities (Workstream E).

Read [`PRODUCT_VISION.md`](PRODUCT_VISION.md) and [`../ROADMAP.md`](../ROADMAP.md) before starting.

---

## 2. Where it is today (honest status)

*Rewritten 2026-11-29, after the independent audit of release 2026.11.0 and its remediation
([`docs/AUDIT_REMEDIATION.md`](AUDIT_REMEDIATION.md)). Released as 2026.11.1 after independent acceptance.*

Live at <https://weiwangstfc.github.io/engineering-ml-studio/>, deployed from `main` by
`.github/workflows/pages.yml` once the tests pass. Apache-2.0. 209 Playwright tests in 12 files and
108 Python tests.

**What works**

- Five modes — Home, Explore, Learn, Project, About — routed by `js/modes.js`.
- **Explore**: six guided lessons (pipe pressure drop, steel yield strength, convective cooling, orifice
  flow, a nonlinear signal, and real critical-heat-flux measurements), each understand → choose → train
  and compare → interpret, with explanations where results first appear. The CHF lesson shows how far
  accuracy carries: random versus laboratory-grouped cross-validation and three unseen laboratories.
- **Learn**: two Python notebooks (pipe; steel), "Preparing your own data", "Beyond this tool".
- **Project**: six stages over the inherited panels, with in-context guidance, a file check after upload,
  twelve regression models (the polynomial response surface added 2026-11-27), model comparison,
  validation, approval, prediction-only operation and monitoring.
- **Statistics corrected and checked against references (2026-11-29):** Student-t intervals with QR least
  squares and aliasing detection; Gaussian-process hyperparameters by maximum marginal likelihood; exact
  quantile regression; split-conformal intervals for models without an interval theory; coverage of all
  twelve models' 95% intervals measured at 0.88–0.96 on five datasets.
- **Privacy:** everything runs in the browser; all libraries are bundled and nothing is loaded from other
  sites; nothing is kept in the browser unless *Local recovery* is switched on. The documents say
  plainly that project files contain each row's values for the inputs and target used.
- One version (`js/build-config.js`, calendar versioning); every asset is cache-busted.
- Files saved by 2026.11.0 still open (tested with fixtures written by that release).

**Open gaps and limits**

| Gap | Where it is tracked |
|---|---|
| Drawing results (plots and tables) still runs on the main thread: about 1–2 s per Train click at 10,000 rows. Training itself runs in a worker since D3b. | presentation follow-up to D3b |
| Tests run in Chromium only. | D4 |
| No accessibility audit yet; narrow screens are best effort (the app is designed for desktop and laptop browsers). | D1, D2 |
| The guided pages are English-only; new privacy and recovery strings are not translated. | D6, audit A12 |
| New combinations of conditions are detected only if the user opts in to storing training rows (combination check). | §8 Decided, 2026-11-29 |
| Conformal intervals have constant width and are calibrated on the validation rows that tuning also uses; GP intervals tend to be too narrow below about 100 training rows. | User guide, Appendix A |
| Project templates, a worked end-to-end project, save/resume UX and data-quality follow-through. | C2–C5 |
| The notebooks repeat the lessons, not the user's own analysis: there is no export of a Project analysis as Python. | B6 |
| `docs/` mixes living documents with point-in-time phase plans (now marked as historical). | F2 |

Items done since this plan was first written: A1–A6, B1–B5, C1, D3a, D3b (2026-11-29), D5 (in part), E1, E3, E4, F1, F3,
F5, and the 2026-11-29 audit remediation (workstreams A–D of that work).

---

## 3. Non-negotiable guardrails

These are long-standing project rules. Breaking one is a bigger problem than any feature is worth.
Confirm with Wei Wang before going near them.

1. **Do not change the ML algorithms, the frozen model IDs, the training pipeline order, the
   saved-project schema, the export schema, or the governance data structures.** Saved projects and
   approved packages in the wild must keep working.
   *One agreed exception:* **D3** moves training onto the existing web worker. That changes *where*
   the pipeline runs, never *what* it computes, and it ships only against a bit-identical-results
   gate. Approved by Wei Wang on 2026-09-24 — see D3a/D3b.
   *Amended 2026-11-29 (§8):* the inherited engine may be corrected where a scientific, statistical or
   software defect has been demonstrated — with a regression test, and without unrelated rewrites.
   Incorrect results are not preserved for compatibility; saved files must still open.
2. **No new browser runtime dependency.** The shipped app has zero runtime npm packages. Plotly and
   CSV Lite are bundled in `vendor/`, and nothing is loaded from other sites (2026-11-29); adding a
   library needs a decision, not a commit.
3. **No build step.** The repository root *is* the deployed site. Plain HTML/CSS/JS, loaded directly.
4. **No server, cloud, account, telemetry or AI service.** Local-only processing is the core promise
   and is asserted by tests that fail on any non-local request.
5. **Preserve attribution.** Yu Duan's original notice (`LICENSES.txt`) and `NOTICE` must survive
   every change. Do not add SPDX headers to inherited files (the 39 files in commit `11ae72e`).
6. **Keep it relative.** The site is served from the `/engineering-ml-studio/` sub-path; a
   root-absolute `/css/...` will 404 in production but work locally.

---

## 4. Licence and naming, in one paragraph

The platform is **Apache-2.0** (`LICENSE`). Contributions are inbound-equals-outbound under §5 — no
agreement to sign. Add an SPDX header to **new** files only:

```js
// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 UK Research and Innovation (UKRI)
```

The **name and logo are not licensed** (Apache-2.0 §6 grants no trademark rights) — they identify
the official training and certification. **Course materials live in a separate repository** and are
not covered by this licence; do not commit curriculum, exercises, solutions or assessment here.

---

## 5. Day one

```bash
git clone git@github.com:weiwangstfc/engineering-ml-studio.git
cd engineering-ml-studio
npm install && npx playwright install chromium
npm run serve          # http://127.0.0.1:8000
npm test               # 119 Playwright tests, ~5 min
python3 -m unittest discover -s tests -p "test_*.py" -v
```

Then read, in this order: [`DEVELOPMENT.md`](DEVELOPMENT.md) →
[`PRODUCT_VISION.md`](PRODUCT_VISION.md) → [`PROJECT_MODE_STAGE_MAPPING.md`](PROJECT_MODE_STAGE_MAPPING.md)
→ [`EXPLORE_MODE.md`](EXPLORE_MODE.md) → [`../CONTRIBUTING.md`](../CONTRIBUTING.md).

Useful orientation facts:

- `js/bootstrap.js` loads 14 scripts sequentially after Plotly. Nothing is a module; everything
  binds to `window`. Tests therefore run assertions *inside* the browser via `page.evaluate`.
- Modes are `#hash`-routed and toggle `.is-hidden` on `#view-*` sections.
- `js/project-shell.js` is presentation only — `showStage`, `goToPanel`, `syncAll`,
  `checkConsistency`. It must never compute anything.
- The Explore → Project handoff in `js/explore.js` (`continueInProject`) is the reference pattern
  for "drive the inherited app through its own controls and change events, never write its state
  directly." Reuse it; several tasks below depend on it.

**Definition of done, for every task**

- Automated test covering the change: Playwright for anything in the browser, Python `unittest` for
  datasets and notebooks. New behaviour without a test is not done.
- Prove the test isn't vacuous — break the implementation, watch the test fail, restore.
- `npm test` and the Python suite both green locally before pushing.
- Topic branch → PR → CI green. Commits explain **why**, not what.
- Docs updated in the same PR when behaviour or deployment changes.

---

## 6. Workstreams

Priority key: **P1** = do first, directly serves a stated aim. **P2** = important, follows.
**P3** = worthwhile, not urgent.

### Workstream A — Engineering content library (P1)

*The single biggest gap. The platform claims mechanics, heat transfer and fluids, and ships one
fluids example. Everything else in the product is ready for more content — Explore renders its
example picker from the `EXAMPLES` array (`js/explore.js:248`), so adding an entry scales the UI for
free. This is also the best first task: it exercises the generator → test → wiring → copy pipeline
end to end and teaches the codebase.*

**Follow the existing pattern exactly:** `scripts/generate_pipe_pressure_drop.py` +
`tests/test_pipe_dataset.py` + a committed CSV + an `examples/README.md` entry.

| ID | Task | Est. |
|---|---|---|
| **A1** | **Heat-transfer dataset: convective cooling / fin heat dissipation.** Generator script driven by a documented correlation, fixed seed, SI units in every column name (`h_w_m2k`, `area_m2`, `delta_t_k`, …). Committed CSV ~500 rows. Python tests mirroring `test_pipe_dataset.py`: determinism for a fixed seed, expected columns and units, physically sensible ranges, no non-finite or negative values, and reproducibility of the committed CSV from documented defaults. | 3–4 d |
| **A2** | **Mechanics dataset: tensile testing of structural steel** (decided by Wei Wang, 2026-09-24). Predict **yield strength** (MPa, and optionally ultimate tensile strength) from composition and microstructure — carbon, manganese and silicon content (wt%), grain size (µm), tempering temperature (°C), test temperature (°C). Build the generator on **Hall–Petch**, `σ_y = σ_0 + k · d^(−1/2)`, plus approximately linear solid-solution strengthening terms. Document the governing equations, coefficient sources, assumptions and simplifications in the module docstring exactly as `generate_pipe_pressure_drop.py` does — that header is the template, not just an example.<br><br>**Why this is a strong teaching choice, and what the copy should exploit:** (i) the `d^(−1/2)` term is genuinely nonlinear against otherwise near-linear composition effects, so a linear model does *acceptably* and a flexible model does *better* — the clearest "why would I use anything beyond a straight line?" lesson in the library; (ii) real tensile testing carries honest specimen-to-specimen scatter, so it can teach irreducible error and noise floors, which the smooth pipe-flow physics of A1 cannot.<br><br>**The synthetic disclaimer matters more here than anywhere else in the set.** Predicted yield strength must never look usable for structural design. State it in the generator docstring, `examples/README.md`, the dataset catalogue (A6) and the Explore narrative (A4) — and keep it consistent with the existing "no safety-critical qualification" scope limit in `PRODUCT_VISION.md`. | 3–4 d |
| **A3** | **Second fluids dataset** distinct from pressure drop — e.g. orifice/venturi flow or drag on a bluff body. Same pattern. | 3 d |
| **A4** | **Wire A1–A3 into Explore.** Add `EXAMPLES` entries with the full narrative: problem statement, why an engineer cares, input/output descriptions with units, the expected physical trend, and the synthetic-data disclaimer. Match the depth of the existing `pipe` entry — the narrative *is* the teaching. | 2 d per dataset |
| **A5** | **Keep the `nonlinear` Explore example, and frame it as a deliberate lesson** (decided by Wei Wang, 2026-09-24 — it stays). It is the only non-engineering example, so its narrative copy should earn its place: present it as "what a hard, noisy problem looks like", the contrast case against the clean physics of A1–A3. Copy only — no data or behaviour change. Do this as part of the A4 copy pass. | 0.5 d |
| **A6** | **Dataset catalogue.** A short page (Learn mode or `examples/README.md` expanded) listing every dataset: the physics it comes from, the governing equation, ranges, seed, and an explicit "synthetic, for training only — not for design" statement. Provenance must be documented before any dataset is used in a paid course. | 1 d |

> **Constraint on all datasets:** synthetic and generated from a documented equation with a fixed
> seed, unless Wei Wang has cleared the provenance and reuse rights of real data. Never imply a
> synthetic dataset is experimental.

### Workstream B — Depth of the learning pathway (P1)

*Aim 1. Explore gets a learner to a trained model; it does less to leave them with transferable
understanding.*

| ID | Task | Est. |
|---|---|---|
| **B1** | **In-context concept explainers.** Short, dismissible "what does this mean?" disclosures next to R², RMSE/MAE, train-vs-test gap, and prediction intervals — in engineering language, with a worked number from the user's own result rather than a generic definition. Presentation layer only; no metric is recomputed. | 4–5 d |
| **B2** | **Overfitting made visible.** A deliberate teaching moment in Explore: show the same data fitted by a too-flexible model, side by side with the sensible fit, and explain the train/test gap. Uses existing models and the existing compare path — no new algorithm. | 3 d |
| **B3** | **Second notebook**, for whichever A-dataset teaches most (likely A2, for contrast with the fluids one). Mirror `notebooks/pipe_pressure_drop.ipynb` structure and its test coverage (`test_notebook_structure.py`, `test_notebook_execution.py`). | 4 d |
| **B4** | **Glossary**, reachable from every mode, linked from the explainers in B1. Engineering-first definitions. | 2 d |
| **B6** | **Export your Project analysis as a Python notebook** (agreed by Wei Wang 2026-12-01; see §8). After training, *Export as Python notebook* writes an `.ipynb`, generated in the browser as plain JSON (no library, no server: guardrails 2–4), that repeats the user's own analysis with pandas and scikit-learn: the same CSV, inputs and target; the same missing-value, encoding and scaling rules; **the same training, validation and test rows** (written as row numbers, so held-out rows match exactly); the chosen model with its tuned settings mapped to the scikit-learn equivalent; the same metrics and intervals (Student-t for linear and polynomial, split-conformal in a few lines of NumPy, GP and quantile from scikit-learn); and the browser's own results alongside for comparison. **Data:** not embedded by default — the notebook reads the user's CSV and checks its columns and row count; embedding is an explicit option with the same notice as project files. The notebook says that the local Jupyter route keeps the data on the computer, while uploading the notebook and CSV to Colab sends them to Google. **Fidelity, stated in the notebook:** linear, polynomial and ridge are closed-form and must agree with the browser to round-off (check each parameterisation, e.g. ridge penalty scaling and the rank-deficiency rule); for the other nine models scikit-learn's implementation differs, so the notebook reports by how much and why. **Acceptance:** (i) generated notebooks for all 12 models run top to bottom in a clean environment (extend `tests/test_notebook_execution.py`); (ii) the split rows are identical and closed-form test metrics agree to 1e-6 relative; (iii) for the other models the agreement is measured and documented per model, not tuned to pass; (iv) no data rows in the export unless the user opts in; (v) no non-local requests (existing tests). **Phases:** B6a — linear, polynomial and ridge, split, preprocessing, metrics and intervals (3–4 d); B6b — the other nine models and the fidelity table (4–5 d). | 7–9 d |
| **B5** | **"Why this model?" guidance** at the Project stage-4 model chooser: when to prefer linear over a tree ensemble, in terms of data size, noise and the need to explain results to a colleague. Static copy, not a recommender. | 2 d |

### Workstream C — Making real projects possible (P1/P2)

*Aim 2, and the least developed part of the platform. The user arrives with a CSV that is messier
than any bundled example.*

| ID | Task | Est. |
|---|---|---|
| **C1** | **Real-data import hardening.** Systematically walk a set of deliberately awkward CSVs — European decimal commas, units embedded in headers, blank rows, mixed types, duplicate columns, thousands separators, dates. For each: a clear, specific, actionable message at the point of failure. Today several fail silently or generically. Write the awkward CSVs as fixtures and test each message. **Do not change the parser's success path** without discussion.<br><br>**Includes a latent bug worth fixing here** (found 2026-09-24): the CSV accept limit is 200,000 rows, roughly 10× what any model can train on and **100× the Gaussian process limit of 2,000**. So a 200k-row CSV loads cleanly, produces a dataset summary, and lets the user pick a target and features — then fails several steps later with `Exact/subset GP state contains 200000 rows; the configured hard limit is 2000`. The error arrives long after the cause and names an internal concept. Warn at **load** time, against the limits of the models the user is likely to reach. See the limit table under Workstream D. | 5–7 d |
| | *Progress 2026-11-27:* a read-only **file check** after upload (`js/file-check.js`) now explains, with examples, effect and fix: decimal commas, units inside values, mostly-text numeric columns, a header row that is really data, text in numeric columns, “missing” codes such as −999, dates, thousands separators, and the model row limits (the latent GP/kNN bug above). Fixtures: `tests/fixtures/awkward/`; bundled datasets raise no findings. **Found:** decimal commas were loaded silently and wrongly — `MLCore.toNumber` strips every comma, so “4,9” became 49. The parser itself is unchanged (see §8, open decision 5). | |
| **C2** | **Project templates.** "Start from a template" that preconfigures a project for a common shape of engineering problem. **Implement as a presentation-layer handoff**, exactly like `continueInProject` in `js/explore.js`: drive Project mode's own controls and change events, write no state directly, unlock no panel, and train nothing automatically. This keeps the saved-project schema untouched. | 6–8 d |
| **C3** | **A worked end-to-end project**, documented: bring a dataset, prepare it, train, validate, approve, predict, record monitoring. Written as the reference an engineer follows for their own work. Doubles as course material scaffolding — keep the *platform-facing* version here, curriculum in the separate repo. | 3 d |
| **C4** | **Save / resume UX.** Saving and reopening projects exists but is undersold and easy to miss. Make the round trip obvious and reassuring. **Schema unchanged** — presentation only. | 3 d |
| **C5** | **Data-quality assistant follow-through.** The identifier/quality warnings exist; make them actionable ("this column looks like an ID — exclude it?") with a one-click response. Note the auto-detect heuristic was recently fixed (`js/ml-core.js`, `ID_NAME_PATTERN` / `continuousMeasurement`); re-read it before touching. | 3 d |

### Workstream D — Platform quality (P2)

| ID | Task | Est. |
|---|---|---|
| **D1** | **Accessibility audit and fixes**, targeting WCAG 2.2 AA. Keyboard-only path through Explore and all six Project stages, focus order and visible focus, form labelling, colour contrast, screen-reader pass on the stage navigation. 47 `aria-` attributes exist but nothing has been audited. Add automated checks where practical. | 5–7 d |
| **D2** | **Responsive pass over Project mode.** The recent fixes (single header, unclipped status readout) were spot repairs. Do the whole six-stage flow at 390 px properly — tables, plots, the advanced disclosures. | 4 d |
| **D3a** | **Spike: move training off the main thread** — *approved 2026-09-24, implementation to follow*. **Time-box strictly to 3 days; produce a written proposal, not code.** Read the four findings below first — they are already established, so do not re-derive them. Settle the three genuinely open questions: (i) **cooperative cancellation** — the worker only checks `cancelled.has(requestId)` between awaits, so a synchronous training loop cannot be interrupted; decide whether loops yield periodically, and how invasive that is in inherited code; (ii) **progress reporting** — `worker-client.js` already handles `PROGRESS` messages but nothing ever sends one, so decide where a progress hook can go in each trainer without restructuring it; (iii) **payload cost** — what crosses the boundary per train, whether it is structured-cloneable, and whether copying a large matrix undoes the benefit. **Start by measuring, not estimating:** train all eleven models on the current main-thread path at 1k / 10k / 50k rows × 30 columns and record wall-clock for each. That shows which models actually need the worker (expect Gaussian process, neural network and gradient boosting to dominate; linear will not), and the same harness becomes the baseline the D3b bit-identical test compares against — so it is not throwaway spike code. **Deliverable: `docs/WORKER_TRAINING_PROPOSAL.md` with the timing table, a go/no-go per model, and a firm estimate for D3b.** | 3 d |
| **D3b** | *Done 2026-11-29: training runs in a worker, gate 46/46 bit-identical (23 cases × worker and main thread); results in `docs/WORKER_TRAINING_PROPOSAL.md`.* **Implement worker-based training**, per the D3a proposal. Non-negotiable gate: a test that trains every model on a fixed seed both ways and asserts **bit-identical** metrics and predictions — write that test *first*, against the current main-thread path, so it is proven meaningful before anything moves. Migrate model by model, each behind its own commit, so any regression bisects cleanly. **Watch the timeout:** `WorkerClient.request()` defaults to 15 s and rejects with "Worker operation timed out"; training must pass a much larger value or opt out, or large jobs will fail spuriously. Keep the existing graceful degradation — if the worker is unavailable, `failureReason` is set and training must still work on the main thread. No algorithm, model ID or schema changes. | 5–8 d, **confirm from D3a** |
| **D4** | **Cross-browser testing.** `playwright.config.js` runs chromium only. Add Firefox and WebKit, fix what falls out. Engineers at large firms are often on locked-down browsers. | 2–3 d |
| **D5** | **Empty and error states.** Every mode should say something useful when it has nothing to show, and every failure should say what to do next. Overlaps D3b, which introduces a training progress state — sequence them together. | 2 d |
| **D6** | **Translate the Engineering ML Studio layer** (deferred by Wei Wang, 2026-11-27). The language selector offers Chinese, Spanish, French and German, but only the screens inherited from Local Regression Studio are translated: with Spanish selected, 0 of 24 Home texts, 0 of 53 Explore texts and 27 of 65 Project stage-1 texts change (measured 2026-11-27). Home, Explore (including the five example narratives), the Project stage names and guidance (`js/project-guidance.js`), Learn and About are English-only; a notice says so when another language is active. Two prerequisites: (i) Explore builds many sentences from fragments and numbers, which the whole-text-node dictionary in `js/i18n.js` cannot translate, so those must become templates first; (ii) **native-speaker review before any translated text is used in a course** — machine translation of technical teaching text is not good enough on its own. Remove the notice when done. | 3–4 d + review |

**D3 groundwork already established** (verified 2026-09-24 — this is why the estimate is 5–8 d, not the
two-to-three weeks a "move training to a worker" task usually implies):

1. **The message plumbing is done.** `js/worker-client.js` is a complete generic client — request/
   response correlation, `PROGRESS` callbacks, `CANCEL`, timeouts, and graceful degradation when
   `Worker` is unavailable. None of it needs designing.
2. **The worker is nearly empty.** `js/lrs-worker.js` is 33 lines and imports only
   `platform-core.js`, handling `PING`, `FINGERPRINT_TEXT` and `MODEL_CAPABILITIES`. The change is
   additive: `importScripts` the three core modules and add a `TRAIN` message type.
3. **The `window` shim already exists.** `self.window = self` at the top of the worker is what lets
   modules that bind to `window` load there. `ml-core.js`, `advanced-core.js` and
   `modelling-core.js` should therefore load **unmodified** — confirm in the spike.
4. **Determinism is in far better shape than assumed.** Every trainer already seeds through
   `ML.mulberry32(seed)`. The only `Math.random` in `js/` is `platform-core.js:63`, generating an
   ID, not training. The bit-identical gate should be achievable rather than aspirational.

Related: the worker reports `workerVersion: '1.0.11'` and `LRSWorkerClient.version` is the same
inherited string — fold both into **F1**.

#### Target dataset size — *proposed, confirm before week 5*

D3a needs a size to design against. The platform already enforces limits, and **they disagree with
each other by two orders of magnitude**:

| Layer | Limit | Where |
|---|---|---|
| CSV accept (denial-of-service guard) | 50 MB, **200,000 rows**, 500 columns | `js/security-core.js:5` |
| k-nearest neighbours | 25,000 rows | `js/modelling-core.js:237` |
| Random forest | 20,000 rows per tree (subsamples above this) | `js/ml-core.js:465` |
| **Gaussian process** | **2,000 rows, hard failure** | `js/advanced-core.js:105` |
| Neural network | 1,000,000 trainable parameters | `js/advanced-core.js:269` |

The inherited engine's real design point is **~20–25k rows**; the 200k figure is a DoS guard, not a
capability claim.

**Proposed target: 10,000 rows × 30 columns. Interactive ceiling: 50,000 × 100.**

- The generated teaching datasets are ~500 rows. A learner's own data — a test-rig log, a simulation
  sweep, a sensor export — is realistically hundreds to low thousands of rows. 10k × 30 covers
  essentially all of it with headroom.
- 10k × 30 is 300,000 doubles, about **2.4 MB**. Memory is a non-issue at that scale; wall-clock
  time is the only real question.
- It sits below every inherited per-model guard, so D3 need not change any of them.

> **A worker does not raise the size limit.** It turns a frozen tab into a responsive one with a
> progress bar and a working cancel. Complexity is unchanged — a Gaussian process is O(n³) time and
> O(n²) memory on a worker thread exactly as on the main thread. D3 is about **responsiveness, not
> scale**. Handling genuinely large data would be a different project (subsampling, algorithmic
> caps, streaming) and is not obviously worth doing: no engineering teaching dataset needs it.

*This target is inferred from the code and the bundled datasets, not from knowledge of who actually
attends the courses. Wei Wang to confirm or replace it — see §8.*

### Workstream E — Course enablement (P2)

*Only what the **platform** needs. Curriculum lives elsewhere.*

| ID | Task | Est. |
|---|---|---|
| **E1** | **Shareable deep links.** `#explore/pipe` or equivalent, so an instructor can send students straight to one activity. Extends the existing hash routing in `js/modes.js`; keep unknown routes falling back to Home as they do now. | 2–3 d |
| **E2** | **Classroom offline mode.** *(Since 2026-11-29 the app always uses its bundled libraries; `?localOnly=1` is no longer needed.)* Bundled libraries — verify it end to end on a genuinely offline machine, document it as the recommended classroom setting, and test that no CDN request escapes. Teaching rooms have bad wifi. | 2 d |
| **E3** | **Reproducibility surfaced in the UI.** Seeds and split settings should be visible and stated in exports, so thirty students can be expected to get the same numbers. Read-only surfacing — do not change defaults. | 2 d |
| **E4** | **Instructor-facing boundary note.** A short `COURSE_MATERIALS.md` stating what belongs in this repo versus the private course repo, so the line does not blur as the platform grows. | 0.5 d |

### Workstream F — Engineering hygiene (P2/P3)

| ID | Task | Est. |
|---|---|---|
| **F1** | **Give the project its own version.** The app still reports the inherited **v1.0.11** in the footer and in generated validation reports. Define a scheme, put it in one place, surface it consistently, and document the release process. Note `tests/project.spec.js` asserts the current footer string — update together. | 2 d |
| | *Done 2026-11-28 for release 2026.11.0:* one version in `js/build-config.js` (calendar versioning), surfaced in the footer, saved files, reports and help; engine modules keep their inherited 1.0.11 as engine provenance; release checklist in `docs/DEVELOPMENT.md`; `tests/release.spec.js` checks consistency. | |
| **F2** | **Consolidate `docs/`.** Fifteen markdown files plus the `html/` help set, several of them point-in-time phase snapshots. Separate living documents from historical records so a newcomer knows what is current. (`ARCHITECTURE_AUDIT.md` is explicitly a Phase 0 snapshot — leave it as a record.) | 2 d |
| **F3** | **Dependency and SBOM refresh.** Confirm `SBOM.cdx.json` and `THIRD_PARTY_NOTICES.md` match what actually ships; add a checklist step to the release process. | 1 d |
| **F4** | **Repo presentation.** Description, topics, social preview. Draft description and 20 topics were prepared on 2026-09-24 and may already be applied. | 0.5 d |
| **F5** | **Rewrite the user guide for the current app** (requested by Wei Wang, 2026-11-27). `docs/html/user-guide.html` is the inherited Local Regression Studio guide, rebranded in 2026-09: it follows the old seven-step workflow ("Step 5 — Split and train", "Step 7 — Predict unknown data"), never mentions Explore, Learn or Project mode, and mixes in release notes ("Models added in v1.0.11"). Its settings explanations remain accurate. Restructure it around the six Project stages with their current names, add Explore and Learn sections, move version history to an appendix, and keep it as the in-depth reference behind the in-app explanations. Then update `HELP_TARGETS` in `js/project-guidance.js` (the Help link opens the guide at the current stage; a test checks the anchors exist) and add a Help link to Explore, which has none because the guide does not cover it yet. The guide must show the new release version and carry a clear **“Back to Engineering ML Studio (Home)”** button on every page, since it opens in its own tab. Overlaps F2. | 1–2 d |
| | *Done 2026-11-28:* `docs/html/user-guide.html` rewritten around Explore, Learn and the six Project stages, with the version and a Back to Home button on every help page; Help opens the current stage or mode. The inherited reference pages keep their detailed content with updated navigation. | |

---

## 7. Suggested sequence

A single engineer, roughly one quarter. Adjust once A1 reveals the real pace.

| Weeks | Focus | Why this order |
|---|---|---|
| 1 | Onboarding, then **A1** | A1 is self-contained, ships something visible, and forces a tour of generator → tests → Explore → docs. |
| 2–4 | **A2, A3, A4, A5, A6** | Closes the headline gap: three engineering domains instead of one. Everything after this teaches better. |
| 5 | **D3a** spike (3 d), then start **B1** | The spike is cheap and now on the critical path — its proposal has to exist early enough to schedule D3b and to answer the classroom dataset-size question. It blocks nothing, so it sits in a gap rather than displacing P1 work. |
| 6–7 | **B1, B2** | Depth on the datasets now available. |
| 8 | **E1, E2, E4** | Cheap, and makes the platform usable in a classroom. Do before the first course. |
| 9–11 | **C1, C2** | The hard, high-value work on aim 2. C1 first — templates are worth little if real data won't load. |
| 12 | **D1, D2** | Accessibility and mobile, before wider promotion. |
| 13–14 | **D3b** with **D5**, then **F1** | The identical-results test is written first. D5's progress/error states land with the worker change rather than after it. Versioning last, so the release records the worker migration. |
| 14 | **B3** | Second notebook. First thing to drop if the quarter has to end at 13. |

> **This is ~14 weeks, not 12.** Approving D3 added the spike plus implementation. It is less than it
> first looked — reading the worker showed the plumbing is already built and the RNG already seeded
> (see the D3 groundwork note under Workstream D), so D3b is estimated at 5–8 days rather than the
> 8–12 assumed before. If 12 weeks is fixed, **defer B3 and D4**: that lands it at 13 and costs only
> the second notebook and cross-browser coverage, neither of which blocks a first course. Confirm the
> real D3b number from the D3a proposal in week 5 rather than trusting this estimate.

**If only three things get done: A1–A4** (engineering breadth), **C1** (real data actually loads),
**B1** (learners understand what they see). Those three move both stated aims furthest.

---

## 8. Decisions needed from Wei Wang

### Still open

3. **Sequencing** — accept ~14 weeks, or defer B3 and D4 to land at 13? See the note under §7.

### Decided

- **2026-12-01 — B6: export a Project analysis as a Python notebook goes on the roadmap.** A comparator check of the
  tools' own pages (2026-12-01; summary in the README, "How it relates to other free tools") found only one free
  tool that exports a no-code analysis as runnable Python — JAXSR, for symbolic regression only; Orange's FAQ says
  its workflows cannot be exported as Python, and jamovi shows R code. Exporting the user's own analysis, with the
  same held-out rows, is therefore the clearest way to strengthen the browser-to-Python pathway. No new runtime
  dependency: the notebook is generated as JSON in the browser.

- **2026-11-29 — Combination check: opt-in, with a clear notice.** Privacy-preserving summaries (centroids,
  Gaussian mixtures) proved unreliable on the CHF data (detection 0–81%, swinging with scaling). Decision: an
  optional stage 4 setting, off by default, keeps a reference sample of up to 2,000 training rows (numeric inputs)
  inside the model; stage 6 flags rows further from every reference row than 95% of the distinct reference rows are
  from each other (`new_combination`; calibrated leave-one-out on the training rows — calibrating on validation rows
  failed under grouped splits, found by independent review). Positive inputs are compared on a log scale. On CHF
  (random split): about 90% of Kim 2000, 65–75% of Lee 1966 and 35–37% of Peterlongo 1966 flagged, with 4–5% false
  alarms; with a laboratory-grouped split: 93–99%, 85–95% and 36–92%. The notice says the sample is in every file that
  contains the model and how to remove it. Tests: `tests/combination.spec.js`.
- **2026-11-29 — Independent audit accepted as the basis for corrective work.** Three independent reviews
  (scientific and ML correctness; software, security and release; documentation) found material problems.
  Work is organised as A privacy, security and trust; B statistical correctness; C CHF teaching and
  evaluation methodology; D documentation, CI and release readiness; E independent final acceptance.
  Progress and evidence: [`docs/AUDIT_REMEDIATION.md`](AUDIT_REMEDIATION.md). **No release until the
  material findings are resolved and independently accepted.**
- **2026-11-29 — Bundled libraries only.** The CDN loading of Papa Parse and Plotly is removed; the app
  loads no code from other sites, and its CSP allows only the same site. `?localOnly=1` is still accepted
  and changes nothing.
- **2026-11-29 — Local recovery is opt-in.** Nothing from a project is kept in the browser unless the user
  switches *Local recovery* on; switching it off deletes the saved copy. A copy saved automatically by
  2026.11.0 is announced at start-up with restore and delete options, not deleted silently.
- **2026-11-29 — Inherited engine may be corrected** (amends guardrail 1). Changes to the inherited
  modelling engine are authorised where needed to correct demonstrated scientific, statistical or software
  defects. Incorrect calculations are not preserved for backward compatibility; unrelated architectural
  rewrites remain out of scope. Each such change carries a regression test and is listed in
  `docs/AUDIT_REMEDIATION.md`.
- **2026-11-29 — Approved-package trust model.** The SHA-256 checksum provides corruption detection only;
  authenticity requires an organisational signature checked against keys pinned in `js/build-config.js`.
  Where such keys are configured, a valid signature is mandatory. Approval records are not verified identities.

- **2026-11-28 — Real data: CHF.** The AI4NTH Summer School critical heat flux data (NRC CHF database; CC0-1.0) are cleared for public release in this repository: `examples/chf_*.csv`, prepared by `scripts/prepare_chf_datasets.py`, and Explore lesson 6.
- **2026-11-28 — F1 version scheme: calendar versioning `YYYY.MM.PATCH`.** The first Engineering ML Studio release is named for the month it ships (e.g. `2026.12.0`); fixes in the same month increment the last number. Saved-file schema versions stay independent.
- **2026-11-28 — Target dataset size.** Comfortable target 10,000 rows × up to 30 columns; supported maximum 25,000 rows (the full CHF dataset). Measured on the 10,424-row CHF data: most models 2–5 s per Train click; neural network 43 s; k-nearest neighbours 78 s with a 76 s freeze — the case for D3b.
- **2026-11-28 — Parser: decimal commas.** Keep `MLCore.toNumber` unchanged (saved models and approved packages read inputs through it) and rely on the upload file check, which flags affected columns as “Fix before modelling” and shows what each value was read as. Revisit only with a versioned migration (F1).
- **2026-11-28 — Sequencing.** The accessibility audit (D1, with D2) is done last, after the remaining feature work and the guide rewrite.
- **2026-11-27 — Polynomial response surface added** (exception to guardrail 1, like D3). The twelfth model, `polynomial` (`js/response-surface-core.js`): degree 2 or 3, optional interactions, least-squares fit with exact analytical prediction intervals; no power terms for 0/1 columns, constant terms dropped, and a refusal below two training rows per term. The original eleven model IDs, the pipeline order and the schemas are unchanged; saved projects and packages keep working, and a polynomial model saves and reloads like any other.
- **2026-11-27 — D6: translation deferred.** Translating only the newest guidance text would have produced a mixed-language interface, so the guided pages stay English-only, with a notice when another language is active, until the whole layer is translated and reviewed (D6).
- **2026-09-24 — A2: tensile testing of structural steel** is the mechanics dataset. Hall–Petch plus
  solid-solution strengthening; yield strength as the target.
- **2026-09-24 — D3 approved.** Training moves off the main thread: spike (D3a) then implementation
  (D3b), against a bit-identical-results gate. Recorded as the one agreed exception to guardrail 1.
- **2026-09-24 — A5: keep the `nonlinear` example.** It stays; its narrative copy is reframed as the
  deliberate "hard, noisy problem" contrast to the physics-based datasets.

### Deferred

- Deferred by Wei Wang on 2026-09-24, tracked here so they are not lost: **trademark filing**
  (UK IPO Class 41) and **STFC IP review** of the `LICENSE` / `NOTICE` / `LICENSES.txt` set.
