# Example datasets — provenance and reuse status

This directory holds the small example CSV files bundled with the application. This document records
what is **confirmed** and what is **reasonable inference** about their provenance, so that their
status is never overstated.

The files fall into two groups:

- **Inherited from Local Regression Studio** (`house_prices_sample.csv`,
  `nonlinear_regression_sample.csv`, `nonlinear_prediction_sample.csv`) — introduced by Yu Duan;
  reusable under the MIT licence (confirmed).
- **New to Engineering ML Studio** (`pipe_pressure_drop_sample.csv`, `convective_cooling_sample.csv`, `steel_tensile_strength_sample.csv`, `orifice_flow_sample.csv`) — documented, deterministic, synthetic engineering datasets created for the problem-led Explore mode, each with a committed generator script. See the individual dataset sections below for details.

> ✅ **Reuse status confirmed.** Yu Duan has confirmed that the **inherited**
> bundled example datasets may be reused under the **MIT licence** (see
> [`../LICENSES.txt`](../LICENSES.txt)). They were introduced by Yu Duan as part
> of the original Local Regression Studio work.
>
> The new Engineering ML Studio datasets—`pipe_pressure_drop_sample.csv`,
> `convective_cooling_sample.csv`, `steel_tensile_strength_sample.csv`, and
> `orifice_flow_sample.csv`—are released under the project's Apache-2.0 licence,
> with copyright in new contributions held by UKRI.

> ℹ️ **Explore-mode change.** The beginner **Explore** mode is now problem-led and uses
> `pipe_pressure_drop_sample.csv` as its primary example; `nonlinear_regression_sample.csv` is kept as
> a clearly-labelled secondary "generic nonlinear" demonstration. `house_prices_sample.csv` has been
> **removed from the Explore path** but the file is **retained** here (unchanged) for Project mode and
> compatibility.
## Dataset catalogue

All datasets are intended for machine-learning practice and exploration. **Do not use these datasets for engineering design, safety-critical calculations, material certification, or real-world decisions.** Where a dataset's origin or generation method is uncertain, that uncertainty is stated explicitly.

| Dataset | Purpose and governing relationship | Input ranges | Seed and generation details |
|---|---|---|---|
| `house_prices_sample.csv` | Demonstrates tabular regression using property features to predict house prices. Governing equation: **not documented**. | Observed numeric ranges: area 46.3–219.5 m²; bedrooms 1–6; age 0–191 years; target price £182,528.79–£963,444.57. These are observed values, not documented generator ranges. | Seed and generator: **not documented**. The data appears programmatically generated, but it is not confirmed to be entirely synthetic or independent of real market data. Training demonstration only; not for property valuation or other real-world decisions. |
| `nonlinear_regression_sample.csv` | Demonstrates nonlinear regression. Exact generating function and noise model: **not documented**. | Observed numeric ranges: time 1–360; x1 −3.0–3.0; x2 −1.122292–1.122058; target 0.161784–4.507024. These are observed values, not documented generator ranges. | Seed and generator: **not documented**. Appears generated for demonstration; exact provenance remains unconfirmed. Training only; not for engineering design or real-world decisions. |
| `nonlinear_prediction_sample.csv` | Companion dataset for demonstrating nonlinear prediction. Exact generating function and noise model: **not documented**. | Observed numeric ranges (not documented generator ranges): time 1–359; x1 −3.0–2.983287; x2 −1.046103–1.122058; target 0.161784–4.431533. | Seed and generator: **not documented**. Appears generated for demonstration; exact provenance remains unconfirmed. Training only; not for engineering design or real-world decisions. |
| `pipe_pressure_drop_sample.csv` | Pipe-flow pressure drop using Darcy–Weisbach: \(\Delta p=f(L/D)(\rho v^2/2)\), with friction factor calculated using Reynolds number and the documented laminar/Haaland correlations. | Length 2–30 m; diameter 0.02–0.20 m; velocity 0.5–4.0 m/s; density 850–1050 kg/m³; dynamic viscosity \(3\times10^{-4}\)–\(2\times10^{-3}\) Pa·s. | Seed 42; 500 rows by default; multiplicative lognormal noise, \(\sigma=0.05\). Synthetic, physically informed training data only—not experimental or validated design data. |
| `convective_cooling_sample.csv` | Convective heat dissipation using Newton's law of cooling: \(Q=hA\Delta T\). | Heat-transfer coefficient 5–500 W/(m²·K); area 0.001–0.5 m²; temperature difference 5–100 K. | Seed 42; 500 rows by default; multiplicative lognormal noise, \(\sigma=0.05\). Synthetic, physically informed training data only—not for thermal design. |
| `steel_tensile_strength_sample.csv` | Synthetic yield-strength demonstration using Hall–Petch strengthening, approximate linear composition terms, and project-defined temperature corrections: \(\sigma_y=\sigma_0+kd^{-1/2}+a_C C+a_{Mn}Mn+a_{Si}Si-0.20(T_{\mathrm{temper}}-400)-0.20(T_{\mathrm{test}}-20)\). The temperature terms are project-defined, simplified effects, not universal material constants. | Carbon 0.02–0.12 wt%; manganese 0.30–1.60 wt%; silicon 0.05–0.50 wt%; grain size 2–50 µm (log-uniform); tempering temperature 200–650 °C; test temperature −20–100 °C. Yield strength about 140–590 MPa. | Seed 42; 500 rows by default; multiplicative lognormal noise, \(\sigma=0.04\). Synthetic training data only—not for structural design, safety-critical use, or material certification. |
| `orifice_flow_sample.csv` | Simplified orifice-flow relationship: \(Q=C_d A\sqrt{2\Delta p/\rho}\), where \(A=\pi d^2/4\). It does not reproduce the full ISO 5167 calculation. | Pressure difference 1,000–100,000 Pa; diameter 0.005–0.050 m; density 850–1050 kg/m³; discharge coefficient 0.60–0.65. | Seed 42; 500 rows by default; multiplicative lognormal noise, \(\sigma=0.05\). Synthetic training data only—not for real flow-system design. |

For the engineering datasets, the ranges above describe the documented generator inputs. Seeds and noise settings are those documented in the corresponding generator sections. For the inherited datasets, undocumented generation details must be established from reliable provenance before being claimed as fact.


## Summary of provenance (inherited files)

*(Applies to the three inherited files. The four new engineering datasets have their own sections
below, with generator documentation.)*

- **[Confirmed]** All three inherited CSVs were introduced in commit **`11ae72e`** ("app body").
- **[Confirmed]** Author of the introducing commit: **Yu Duan** — `MarLen <y.duan@imperial.ac.uk>`,
  dated **2026-07-16**.
- **[Confirmed]** **Reuse is permitted under the MIT licence**, as confirmed by Yu Duan. The files
  are covered by the repository's existing licence file [`../LICENSES.txt`](../LICENSES.txt) as part
  of the original work; there is no separate dataset licence file, and none is required.
- **[Reasonable inference]** The files appear **programmatically generated / synthetic** for
  demonstration (see per-file evidence below). No claim is made that they originate from physical
  experiments or real-world measurements.
- **[Not documented]** No generator script or data dictionary is included, so the exact generating
  functions are not recorded here.

---

## `house_prices_sample.csv`

- **Location:** `examples/house_prices_sample.csv`
- **Rows:** 400 (plus header)
- **Columns:** `property_id`, `area_sq_m`, `bedrooms`, `age_years`, `neighbourhood`,
  `energy_rating`, `has_garden`, `price`
- **Categorical vocabularies:** `neighbourhood` ∈ {Central, East, North, South, West};
  `energy_rating` ∈ {A, B, C, D, E}; `has_garden` ∈ {yes, no}
- **Approximate purpose:** demonstration dataset for tabular regression with mixed
  numeric/categorical features predicting `price`.
- **Appears:** **generated (reasonable inference).**
- **Evidence:** sequential synthetic identifiers (`P0001`, `P0002`, …); small, tidy categorical
  vocabularies; filename contains `sample`; no missing values observed in spot checks.
- **Introducing commit / author:** `11ae72e` — Yu Duan (`MarLen <y.duan@imperial.ac.uk>`), 2026-07-16.
- **Licence / attribution:** reusable under the MIT licence (confirmed by Yu Duan); see
  `../LICENSES.txt`.
- **Unresolved concern:** cannot confirm whether values are purely synthetic or modelled on real
  market data.

## `nonlinear_regression_sample.csv`

- **Location:** `examples/nonlinear_regression_sample.csv`
- **Rows:** 360 (plus header)
- **Columns:** `time`, `x1`, `x2`, `source`, `regime`, `target`
- **Categorical vocabularies:** `source` ∈ {lab-A, lab-B, lab-C, lab-D}; `regime` ∈ {low, mid, high}
- **Approximate purpose:** demonstration dataset for nonlinear regression (training).
- **Appears:** **generated (reasonable inference).**
- **Evidence:** `x1` is a clean evenly-spaced sweep from `-3.0` to `3.0` (a linspace);
  `time` is a simple integer sequence; filename contains `sample`; tidy categorical vocabularies.
- **Introducing commit / author:** `11ae72e` — Yu Duan (`MarLen <y.duan@imperial.ac.uk>`), 2026-07-16.
- **Licence / attribution:** reusable under the MIT licence (confirmed by Yu Duan); see
  `../LICENSES.txt`.
- **Unresolved concern:** the exact generating function and any noise model are not documented.

## `nonlinear_prediction_sample.csv`

- **Location:** `examples/nonlinear_prediction_sample.csv`
- **Rows:** 180 (plus header)
- **Columns:** `time`, `x1`, `x2`, `source`, `regime`, `target`
- **Approximate purpose:** companion "unknown data" file for the prediction step of the nonlinear
  example (same schema as the regression sample).
- **Appears:** **generated (reasonable inference).**
- **Evidence:** same schema and structure as `nonlinear_regression_sample.csv`; evenly-spaced `x1`;
  filename contains `sample`.
- **Introducing commit / author:** `11ae72e` — Yu Duan (`MarLen <y.duan@imperial.ac.uk>`), 2026-07-16.
- **Licence / attribution:** reusable under the MIT licence (confirmed by Yu Duan); see
  `../LICENSES.txt`.
- **Unresolved concern:** relationship to the regression file (e.g. shared generator/seed) is not
  documented.

---

## `pipe_pressure_drop_sample.csv` (new — Explore mode primary)

- **Location:** `examples/pipe_pressure_drop_sample.csv`
- **Rows:** 500 (plus header)
- **Columns (units embedded in the names):** `pipe_length_m`, `pipe_diameter_m`, `flow_velocity_m_s`,
  `fluid_density_kg_m3`, `dynamic_viscosity_pa_s`, `pressure_drop_kpa` (target).
- **Purpose:** the primary, problem-led **Explore**-mode demonstration — predict the pressure drop
  along a pipe from its geometry and the flow conditions (a core mechanical/thermal engineering
  quantity).
- **Status:** **synthetic, documented, physically-informed — a training demonstration only.** It is
  **not** experimental, validated, safety-grade, or design-quality data, and must not be used for real
  design decisions.
- **Governing physics:** the **Darcy–Weisbach** equation Δp = f·(L/D)·(ρ·v²/2), with the Darcy
  friction factor *f* obtained from the Reynolds number Re = ρvD/μ — laminar `f = 64/Re` for
  Re < 2300, and the explicit **Haaland** correlation for turbulent flow. Absolute wall roughness is
  held constant at ε = 0.045 mm (typical commercial steel) and is **documented, not an input feature**.
- **Assumptions / simplifications:** fully-developed, steady, single-phase, incompressible, Newtonian
  flow in a straight, constant-diameter, circular pipe; no fittings, bends, entrance, or elevation
  losses (friction only); a hard laminar/turbulent switch at Re = 2300 in the generator. With the sampling ranges below, every row is turbulent (Re ≈ 7,700 to 1.8 million), so the laminar branch is never used; the curvature a linear fit misses comes from Δp ∝ v², L/D and the friction factor, not from a laminar–turbulent kink. (Corrected 2026-11-29; the earlier text claimed a kink.)
- **Sampling ranges:** length 2–30 m (uniform); diameter 0.02–0.20 m (log-uniform); velocity
  0.5–4.0 m/s (uniform); density 850–1050 kg/m³ (uniform); viscosity 3×10⁻⁴–2×10⁻³ Pa·s (log-uniform).
- **Noise model:** each pressure drop is multiplied by `exp(N(0, σ))` with σ = 0.05 (~5% relative
  scatter) — multiplicative lognormal noise, so values stay strictly positive.
- **Determinism:** generated with numpy `default_rng(seed)`, default **seed = 42**; the same seed, row
  count, and numpy version reproduce byte-identical output.
- **Generator (documented, reproducible):**
  [`../scripts/generate_pipe_pressure_drop.py`](../scripts/generate_pipe_pressure_drop.py). Regenerate
  the bundled file with:

  ```bash
  python3 scripts/generate_pipe_pressure_drop.py --rows 500 --seed 42
  ```

- **Tests:** [`../tests/test_pipe_dataset.py`](../tests/test_pipe_dataset.py) checks the columns/units,
  row count, strictly-positive/finite values, sensible ranges, determinism, and that the committed CSV
  matches a fresh default generation byte-for-byte.

- **Introducing author / copyright:** new Engineering ML Studio contribution (Wei Wang, STFC);
  copyright in this new contribution held by **UKRI**.

- **Licence:** Apache-2.0 (the project's licence); see the repository licence files.

## `convective_cooling_sample.csv` (new — Explore mode)

- **Location:** `examples/convective_cooling_sample.csv`

- **Rows:** 500 (plus header)

- **Columns (units embedded in the names):** `h_w_m2k`, `area_m2`, `delta_t_k`,
  `heat_dissipation_w` (target).

- **Purpose:** a synthetic, problem-led **Explore**-mode demonstration — predict heat dissipation from a convective heat-transfer coefficient, heat-transfer surface area, and temperature difference.

- **Status:** **synthetic, documented, physically-informed — a training demonstration only.** It is
  **not** experimental, validated, safety-grade, or design-quality data, and must not be used for real
  design decisions.

- **Governing physics:** Newton's law of cooling, `Q = h · A · ΔT`, where `Q` is the heat-transfer rate
  in watts, `h` is the convective heat-transfer coefficient in W/m²K, `A` is the heat-transfer surface
  area in m², and `ΔT` is the temperature difference in K.

- **Assumptions / simplifications:** steady-state convective heat transfer; the heat-transfer coefficient
  is treated as an input; the surface temperature and surrounding-fluid temperature are represented by
  their temperature difference; radiation, conduction losses through supports, and other secondary effects
  are not modelled.

- **Sampling ranges:** heat-transfer coefficient 5–500 W/m²K (uniform); surface area 0.001–0.5 m²
  (uniform); temperature difference 5–100 K (uniform).

- **Noise model:** each heat-dissipation value is multiplied by `exp(N(0, σ))` with σ = 0.05
  (~5% relative scatter) — multiplicative lognormal noise, so values stay strictly positive.

- **Determinism:** generated with numpy `default_rng(seed)`, default **seed = 42**; the same seed,
  row count, and numpy version reproduce the same output.

- **Generator (documented, reproducible):**
  [`../scripts/generate_convective_cooling.py`](../scripts/generate_convective_cooling.py). Regenerate
  the bundled file with:

  ```bash
  python3 scripts/generate_convective_cooling.py --rows 500 --seed 42
  ```

- **Tests:** [`../tests/test_convective_cooling_dataset.py`](../tests/test_convective_cooling_dataset.py) checks the columns/units,
  row count, strictly-positive/finite values, sensible ranges, determinism, and that the committed CSV
  matches a fresh default generation byte-for-byte.

- **Introducing author / copyright:** new Engineering ML Studio contribution; copyright in this new
  contribution held by **UKRI**.

- **Licence:** Apache-2.0 (the project's licence); see the repository licence files.

## `steel_tensile_strength_sample.csv` (new — Explore mode)

- **Location:** `examples/steel_tensile_strength_sample.csv`
- **Rows:** 500 (plus header)
- **Columns (units embedded in the names):** `carbon_wt_pct`, `manganese_wt_pct`, `silicon_wt_pct`, `grain_size_um`, `tempering_temperature_c`, `test_temperature_c`, `yield_strength_mpa` (target).
- **Purpose:** a synthetic, problem-led **Explore**-mode demonstration — predict structural-steel yield strength from chemical composition, grain size, tempering temperature, and tensile-test temperature.
- **Status:** **synthetic, documented, physically-informed — a training demonstration only.** It is **not** experimental, validated, safety-grade, or design-quality data, and must not be used for structural design, safety-critical qualification, material certification, or real engineering decisions.
- **Governing physics:** Hall–Petch strengthening combined with approximately linear solid-solution strengthening:
  `σ_y = σ_0 + k · d^(-1/2) + a_C · C + a_Mn · Mn + a_Si · Si`
  where grain size contributes nonlinearly through `d^(-1/2)`, while the composition terms are approximately linear.
- **What it teaches:** the Hall–Petch term is the dominant source of variation (roughly 90% of the noise-free signal variance), and it is curved. A linear model therefore does *acceptably* (test R² about 0.73 in Explore) and flexible models do clearly *better* (about 0.86–0.95) — the library's clearest "why go beyond a straight line?" example. The 4% specimen scatter sets a noise floor (R² about 0.98) that no model can beat. `tests/test_steel_dataset.py` guards both properties so a future coefficient change cannot silently remove the lesson.
- **Coefficient sources:** `σ_0 = 53.9 MPa`, `a_Mn = 32.3 MPa/wt%`, and `a_Si = 83.2 MPa/wt%` are based on literature values used for simplified structural-steel strengthening relationships. The Pickering relationship gives a Hall–Petch coefficient of `17.4 MPa·√mm`, which is converted here to approximately `550.2 MPa·√µm` to match the grain-size unit used by the generator. The carbon coefficient (`a_C = 500 MPa/wt%`) and the temperature coefficients are project-defined effective coefficients for this synthetic teaching dataset rather than universal literature material constants. The carbon value is deliberately far below the dissolved-carbon solid-solution coefficient (~5000 MPa/wt%): in these steels most carbon is present as pearlite or carbides, not in solution, and using the dissolved value made carbon explain over 90% of the variance and hid the Hall–Petch nonlinearity.
- **Literature reference:** the generator documents the Pickering (1971)
  reference and explains which coefficients are literature-based and which are
  project-defined. See
  [`../scripts/generate_steel_tensile_strength.py`](../scripts/generate_steel_tensile_strength.py)
  for the full reference and coefficient details.
- **Assumptions / simplifications:** grain size is treated as the effective microstructural variable relevant to yielding; carbon, manganese and silicon contributions are approximated as linear; tempering temperature and test temperature are represented using simplified empirical corrections. Phase composition, heat-treatment history, dislocation density, precipitation, texture, strain rate, and other metallurgical effects are not modelled explicitly.
- **Sampling ranges:** carbon 0.02–0.12 wt% (uniform); manganese 0.30–1.60 wt% (uniform); silicon 0.05–0.50 wt% (uniform); grain size 2–50 µm (log-uniform, so the strongly curved small-grain region of `d^(-1/2)` is well sampled); tempering temperature 200–650 °C (uniform); test temperature −20–100 °C (uniform).
- **Noise model:** each yield-strength value is multiplied by `exp(N(0, σ))` with `σ = 0.04` (~4% relative scatter) — multiplicative lognormal noise, so values remain strictly positive.
- **Determinism:** generated with numpy `default_rng(seed)`, default **seed = 42**; the same seed, row count, and numpy version reproduce byte-identical output.
- **Generator (documented, reproducible):** [`../scripts/generate_steel_tensile_strength.py`](../scripts/generate_steel_tensile_strength.py). Regenerate the bundled file with:

  ```bash
  python3 scripts/generate_steel_tensile_strength.py --rows 500 --seed 42
  ```
- **Tests:** [`../tests/test_steel_dataset.py`](../tests/test_steel_dataset.py) checks the columns/units, row count, strictly-positive/finite values, sensible input ranges, determinism, validation, and that the committed CSV matches a fresh default generation byte-for-byte.
- **Introducing author / copyright:** new Engineering ML Studio contribution; copyright in this new contribution held by **UKRI**.
- **Licence:** Apache-2.0 (the project's licence); see the repository licence files.

## `orifice_flow_sample.csv` (new — Explore mode)

* **Location:** `examples/orifice_flow_sample.csv`

* **Rows:** 500 (plus header)

* **Columns (units embedded in the names):** `pressure_difference_pa`, `orifice_diameter_m`, `fluid_density_kg_m3`, `discharge_coefficient`, `flow_rate_m3_s` (target).

* **Purpose:** a synthetic, problem-led **Explore**-mode demonstration — predict volumetric flow rate through a simplified circular orifice from pressure difference, orifice diameter, fluid density, and an effective discharge coefficient.

* **Status:** **synthetic, documented, physically-informed — a training demonstration only.** It is **not** experimental, validated, safety-grade, or design-quality data, and must not be used for real design decisions.

* **Governing physics:** the simplified orifice-flow relationship `Q = C_d · A · sqrt(2 · Δp / ρ)`, where `Q` is volumetric flow rate in m³/s, `C_d` is the discharge coefficient, `A` is the orifice area in m², `Δp` is the pressure difference in Pa, and `ρ` is the fluid density in kg/m³. For a circular orifice, `A = π · d² / 4`.

* **Coefficient/source note:** ISO 5167-2:2022 provides the standardised treatment of measurement using orifice plates in full circular conduits. This dataset uses a deliberately simplified representation and does **not** attempt to reproduce the full ISO 5167 calculation procedure. The discharge-coefficient range is a **project-defined effective range for this synthetic teaching dataset**, rather than a universal literature constant.

* **Assumptions / simplifications:** steady, single-phase, incompressible flow; positive pressure difference representing the pressure drop across the orifice; circular opening; fluid density treated as constant for each generated sample. Compressibility, cavitation, multiphase flow, detailed upstream/downstream geometry, pipe fittings, installation effects, and Reynolds-number-dependent discharge-coefficient behaviour are not modelled explicitly.

* **Sampling ranges:** pressure difference 1,000–100,000 Pa (uniform); orifice diameter 0.005–0.050 m (uniform); fluid density 850–1,050 kg/m³ (uniform); discharge coefficient 0.60–0.65 (uniform). These are **synthetic teaching ranges** and are not claimed to represent all real orifice-flow applications.

* **Noise model:** each flow-rate value is multiplied by `exp(N(0, σ))` with `σ = 0.05` (~5% relative scatter) — multiplicative lognormal noise, so values remain strictly positive.

* **Determinism:** generated with numpy `default_rng(seed)`, default **seed = 42**; the same seed, row count, and parameters reproduce the same generated dataset.

* **Generator (documented, reproducible):** [`../scripts/generate_orifice_flow.py`](../scripts/generate_orifice_flow.py). Regenerate the bundled file with:

  ```bash
  python3 scripts/generate_orifice_flow.py --rows 500 --seed 42
  ```

* **Tests:** [`../tests/test_orifice_dataset.py`](../tests/test_orifice_dataset.py) checks the columns/units, row count, strictly-positive/finite values, sensible input ranges, determinism, validation, and that the committed CSV matches a fresh default generation byte-for-byte.

* **Introducing author / copyright:** new Engineering ML Studio contribution; copyright in this new contribution held by **UKRI**.

* **Licence:** Apache-2.0 (the project's licence); see the repository licence files.


---

## Recommended follow-up (optional)

- Reuse permission is **confirmed** (MIT, per Yu Duan); no further licensing action is required to
  use these files as examples.
- The new `pipe_pressure_drop_sample.csv` already ships with a documented generator and data
  dictionary (above); the same could optionally be added retrospectively for the inherited files.
- Optionally, record or add a generator script and a short data dictionary for each inherited file, so
  the synthetic construction is reproducible and documented.
- Continue to avoid describing these datasets as derived from real physical or experimental data
  unless such an origin is ever positively established.

## `data_template.csv` (layout template — not a dataset)

A six-row example of how to lay out your own data for Project mode: one row per measurement, one column per
variable, units in the column names, a sample identifier, a categorical column (`material`), and one value left
blank to show how missing data should look. The values are **placeholders**, not measurements; replace them with your
own data. See "Preparing your own data" in the app's Learn page.

## Critical heat flux (CHF) — real measured data (Explore lesson 6 and Project mode)

- **Files:**
  - `chf_full.csv` — the training pool: 23,423 rows from **57** laboratories, all variables.
  - `chf_sample.csv` — 2,500 rows of `chf_full.csv` (seed 42), used by Explore lesson 6.
  - three **unseen laboratories**, kept out of both files above: `chf_unseen_lab_kim2000.csv` (482 rows),
    `chf_unseen_lab_lee1966.csv` (194 rows), `chf_unseen_lab_peterlongo1966.csv` (338 rows).
- **Status:** **real experimental data** — water flowing upwards through uniformly heated round tubes, compiled from
  60 published experimental sources.
- **Source:** U.S. Nuclear Regulatory Commission (NRC) CHF database, the experimental basis of the 2006 CHF look-up
  table (Groeneveld et al., 2006), as distributed with the AI4NTH Summer School.
- **Licence:** CC0-1.0 (public-domain dedication), per the summer-school metadata. Public release here confirmed by
  Wei Wang on 2026-11-28.
- **Columns:** `tube_diameter_m`, `heated_length_m`, `pressure_kpa`, `mass_flux_kg_m2_s`, `outlet_quality`,
  `inlet_subcooling_kj_kg` and `inlet_temperature_c` (full and unseen-laboratory files only), `chf_kw_m2` (target),
  `source` (the publication each row comes from). Values are unchanged from the source; only names were converted
  to the project convention. Exact duplicate rows (same five inputs and CHF) were removed: 75 from the pool and 67
  within the unseen laboratories, mostly in Lee 1966.
- **What the unseen laboratories are, precisely** (checked by the tests):
  - *Unseen:* no row and no laboratory of these files appears in `chf_full.csv` or `chf_sample.csv`.
  - *Out of domain, jointly:* every input lies **inside** the training ranges, yet in standardised log inputs at
    least 85% of each laboratory's rows are further from their nearest training row than 95% of training rows are
    from theirs. A per-variable range check — like Project mode's applicability check — calls these rows "within
    range"; the combinations of conditions are nevertheless new. (Explore measures this against its 1,750-row training split rather than the full pool, so it reports somewhat lower shares, and Peterlongo 1966 is the least unusual of the three.) The summer school calls these sources
    "out-of-domain" without a definition; this is the definition used here.
- **Use one of** outlet quality, inlet subcooling or inlet temperature as an input, not several: they are
  thermodynamically linked. The sample keeps outlet quality only.
- **Teaching uses:**
  - *Random versus grouped evaluation:* rows from one laboratory resemble each other, so a random split scores
    familiar laboratories. Explore lesson 6, stage 4, compares random and laboratory-grouped cross-validation on the
    same rows; in Project mode use a source-grouped split (stage 4) with `source` as the group column.
  - *Unseen laboratories and extrapolation:* train on `chf_full.csv` or `chf_sample.csv` (leave `source` out of the
    inputs), then predict an unseen-laboratory file in Project stage 6. Note that the range check reports the rows as within the training ranges, while the errors are larger, very much so for Kim 2000: inside the ranges is not inside the domain. Switch on the opt-in combination check in stage 4 before training and most Kim 2000 rows are flagged as new combinations.
  - Interaction effects: the effect of mass flux depends on quality.
- **Not for design or safety analysis.** A model trained here is not a validated CHF correlation.
- **Reproducible:** `python3 scripts/prepare_chf_datasets.py --source <summer-school datasets folder>` writes all five
  files; the sample is a seed-42 random draw from the full file. Changed 2026-11-29 after an independent audit found
  that the earlier "out-of-domain" files were also contained in the full file and partly in the sample.
  Tests: [`../tests/test_chf_dataset.py`](../tests/test_chf_dataset.py).

