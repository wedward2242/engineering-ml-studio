# Audit remediation (2026-11-29)

Tracking record for the corrective work that followed the independent audit of release 2026.11.0
(WORKPLAN §8, 2026-11-29). It maps each finding to its fix and to the evidence that the fix works.
**No release until every material finding (MAJOR or above) is resolved and independently accepted (E).**

Evidence classes: **R** independently reproduced · **S** verified by source inspection ·
**M** reviewer-reported measurement not yet reproduced · **U** unresolved uncertainty.

Status: **open** · **fixed** (fix and regression test merged or in an open PR) · **accepted** (passed the E review).

## Review log

| Date | Scope | Reviewer | Verdict |
|---|---|---|---|
| 2026-11-29 | Workstream A (PR #17), round 1 | independent reviewer | REJECT: A5 wording incomplete (MAJOR); signer name spoofable, one vacuous test assertion, translations (MINOR) |
| 2026-11-29 | Workstream A, round 2 (targeted re-check) | same reviewer | **ACCEPT WITH LIMITATIONS**: findings resolved; translations recorded as limitation A12; the reviewer could not run Playwright (tool guard), so test results are the implementer's |

## Findings

| ID | Severity | Finding | Evidence class (audit) | Workstream | Status | Fix and test |
|---|---|---|---|---|---|---|
| A1 | MAJOR | Default site loaded Papa Parse and Plotly from jsDelivr without integrity checks, contrary to PRIVACY.md; default path untested | R | A | fixed | CDN code removed (`js/bootstrap.js`), CSP same-site only; `tests/trust.spec.js` A1 opens the default address and fails on any off-site request |
| A2 | MAJOR | Recovery snapshot saved automatically, including per-row data; guide said nothing is stored | R | A | fixed | Opt-in (`js/recovery-core.js`), off deletes the copy, 2026.11.0 copies announced; `trust.spec.js` A2 |
| A3 | MAJOR | PRIVACY, SECURITY, THREAT_MODEL and the security help page described editions, launchers and hybrid mode that do not exist | S | A | fixed | Rewritten for the single static build; help page regenerated from the Markdown |
| A4 | MAJOR (new, found in A) | "The original CSV is not included" was misleading: project files and recovery copies hold every row's values for the selected inputs and target | S | A | fixed | Wording corrected in the app, PRIVACY.md, guide and reports; behaviour kept (result plots need it) |
| A5 | MINOR → MAJOR for keyed deployments | Approved package accepted after its signature was removed, even with trusted keys configured; "SHA-256 verified" implied tamper protection | R | A | fixed | Signature mandatory when keys are configured; checksum labelled corruption detection in the app, guides and exports (`integrity_verified` column replaced by `checksum_matched` and `signature_verified`); signer shown by pinned key ID (the signer name is not covered by the signature); trust table in SECURITY.md; `trust.spec.js` A3 (stripped, unsigned, edited-after-signing rejected; edited-and-resealed accepted without keys, labelled honestly; label checked through the interface). A-review round 1 found the wording incomplete; fixed |
| A6 | MINOR | Worker script, its imports and `vendor/` files not cache-busted | R | A | fixed | `?v=` carried to worker, its imports and vendor files; `trust.spec.js` A1 |
| A7 | MINOR | Stale `1.0.11` version in `security-core.js`, `recovery-core.js` and two help pages | S | A | fixed | Read from `js/build-config.js`; help pages carry `data-doc-version` |
| A8 | — | Malicious CSV content (XSS) | S (sound) | A | fixed (test added) | `trust.spec.js` A4: HTML in headers, categories and file name is shown as text |
| A9 | MINOR | SBOM and licence notices incomplete (CSV Lite licence, Plotly MIT text, Papa Parse) | S | A | fixed | SBOM v3 with hashes and purl; full Plotly MIT text in THIRD_PARTY_NOTICES.md |
| A10 | MINOR | Recovery summary always reported 0 fitted models | R | A | fixed | `countArtifacts` in `js/recovery-core.js`; `trust.spec.js` A2 |
| A11 | MAJOR (new, inherited) | Loading **any** approved package through the interface failed ("lifecycleStatus is not defined", present since the inherited code), so prediction-only mode never worked | R | A | fixed | Defined in `renderApprovedPackageSummary`; `trust.spec.js` A3 loads a package and predicts with it |
| A12 | MINOR | New privacy and recovery strings are English-only in the translated workspace | S | A | limitation | Not machine-translated, per the D6 decision (no unreviewed translations); English shown |
| B1 | MAJOR | Polynomial model fails with tuning or cross-validation | R | B | open | |
| B2 | MAJOR | Linear-model prediction intervals use the normal quantile instead of Student-t (polynomial and linear regression) | S (+M coverage) | B | open | |
| B3 | MAJOR | Rank deficiency / aliased polynomial terms not detected (zero-width intervals) | M | B | open | |
| B4 | MAJOR | Neural-network cross-validation early-stops on the held-out fold | S | B | open | |
| B5 | MAJOR | Gaussian-process default intervals badly under-cover (reported 1–15% for nominal 95%) | S (defaults) + M (coverage) | B | open | |
| B6 | — | Quantile, elastic-net and Huber correctness (audit coverage gap) | investigated | B | see B7–B10 | Explorer report 2026-11-29: elastic-net and Huber coefficients match scikit-learn |
| B7 | CRITICAL (new) | Linear quantile regression does not converge (subgradient, tiny steps): the "conditional" band is roughly the overall spread of the target; tail pinball loss 2–30× optimal | M | B | open | |
| B8 | MAJOR (new) | Huber interval uses the non-robust SD of training residuals: far too wide with outliers, under-covers contaminated data | M | B | open | |
| B9 | MAJOR (new) | Elastic-net interval uses in-sample residual SD without a degrees-of-freedom correction: 23–52% coverage at n=40, p=30 | M | B | open | |
| B10 | MINOR (new) | Elastic-net, Huber and quantile non-convergence is silent; tolerances absolute in target units | M | B | open | |
| C1 | MAJOR | CHF lesson calls a random-split score "a strong fit" that "generalises"; laboratory-held-out R² is much lower | R | C | open | |
| C2 | MAJOR | CHF "out-of-domain" files are contained in the full file and partly in the training sample, and are inside its ranges | R | C | open | |
| D1 | MINOR | Home and upload area said 50,000 rows; decision is 25,000 | S | D | fixed (in A) | `index.html`, `js/i18n.js` |
| D2 | MINOR | Help pages cite five guides that do not exist; troubleshooting advises a launcher | S | D | partly fixed (in A) | User guide, approval and validation pages fixed; model options page remains |
| D3 | MINOR | Model options page: 12 dead anchors, no polynomial entry, "v1.0.11" | S | D | open | |
| D4 | MINOR | Contributor documents (WORKPLAN §2, ROADMAP, CONTRIBUTING, PROJECT_STATUS) present stale status as current | S | D | open | |
| D5 | MINOR | Pages deploys untested commits; CI on Node 18 (end of life) | S | D | open | |
| D6 | MINOR | Missing tests: save-and-reopen round trip, older saved-file compatibility | S | D | open | |
| D7 | MINOR | Pipe dataset docs claim a laminar–turbulent "kink" the data never reaches | S | D | open | |
| D8 | OBSERVATION | Feature list counts unique values from a sample (e.g. "15 unique" for 60 sources) | U | D | open | |
