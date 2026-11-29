# Files saved by release 2026.11.0

Generated with the released application (commit 906f7f5, application code identical to tag
`v2026.11.0`) from `pipe-120-rows.csv` (the first 120 rows of `examples/pipe_pressure_drop_sample.csv`):

- `project-2026.11.0.mlproject.json` — a project with two experiments (linear regression, ridge regression);
- `polynomial-2026.11.0.mlmodel.json`, `gp-2026.11.0.mlmodel.json` — single-model files;
- `expected-predictions-2026.11.0.json` — the predictions and intervals the 2026.11.0 app made for the first
  five rows of `pipe-120-rows.csv` with each model.

`tests/compatibility.spec.js` checks that later versions open these files and make the same point
predictions, and that intervals whose method has since been corrected are labelled accordingly.
Do not regenerate them with a later version: their value is that they come from 2026.11.0.
