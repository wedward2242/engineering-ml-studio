#!/usr/bin/env python3
# SPDX-License-Identifier: Apache-2.0
# Copyright 2026 UK Research and Innovation (UKRI)
r"""Prepare the critical heat flux (CHF) example datasets from the AI4NTH Summer School files.

This is the first **real, measured** dataset bundled with Engineering ML Studio. Unlike the
synthetic examples, it is not generated from an equation: it is a compilation of published
experiments on water flowing upwards through uniformly heated round tubes.

Source and licence
------------------
* Source: U.S. Nuclear Regulatory Commission (NRC) CHF database, the experimental basis of the
  2006 CHF look-up table (Groeneveld et al., 2006), as distributed with the AI4NTH Summer School
  (``datasets/`` folder; metadata in ``datasets/chf_case_study/metadata.yaml``).
* Licence: CC0-1.0 (public-domain dedication), as recorded in that metadata. Public release in
  this repository was confirmed by Wei Wang on 2026-11-28 (WORKPLAN §8, Decided).

What this script does
---------------------
It reads the summer-school CSVs and writes, into ``examples/``:

* ``chf_full.csv`` — the training pool: every row of ``chf_ong.csv`` **except** the three
  laboratories held out below, with exact duplicate rows removed (same five inputs and the same
  CHF; the first occurrence is kept). 57 experimental sources.
* ``chf_sample.csv`` — a reproducible random sample of 2,500 rows of ``chf_full.csv`` (seed 42),
  small enough for Explore to train instantly, keeping the source laboratory as a column.
* ``chf_unseen_lab_kim2000.csv``, ``chf_unseen_lab_lee1966.csv``,
  ``chf_unseen_lab_peterlongo1966.csv`` — three laboratories that appear in **no** training file.
  The summer school labels them "out-of-domain" without a definition, and its own train,
  validation and test files exclude them. Here the claim is made explicit and checked by
  ``tests/test_chf_dataset.py``:

  - *unseen laboratory*: no row or source of these files appears in ``chf_full.csv`` or
    ``chf_sample.csv``;
  - *out of domain*, defined jointly: in standardised log inputs (log of diameter, length,
    pressure and mass flux; outlet quality as is), at least 85% of each laboratory's rows are
    further from their nearest training row than 95% of training rows are from theirs.
    Each variable on its own lies **inside** the training range, so a per-variable range
    check would call these rows "within range" — the teaching point.

Changed 2026-11-29 (independent audit, finding C2): the earlier "out-of-domain" files were also
contained in the full file and partly in the sample, and no domain was defined.

Columns are renamed to the project convention (snake_case, unit in the name); values are not
changed. The row counter and the numeric reference ID are dropped; the reference name is kept as
``source`` so that grouped (source-wise) splits can be taught.

Variables
---------
=====================  ===============================  =========
column                 meaning                          unit
=====================  ===============================  =========
tube_diameter_m        inside diameter of the tube      m
heated_length_m        heated length                    m
pressure_kpa           system pressure                  kPa
mass_flux_kg_m2_s      mass flux                        kg/(m²·s)
outlet_quality         thermodynamic quality at outlet  —
inlet_subcooling_kj_kg inlet subcooling (full only)     kJ/kg
inlet_temperature_c    inlet temperature (full only)    °C
chf_kw_m2              critical heat flux (target)      kW/m²
source                 publication the row comes from   text
=====================  ===============================  =========

Outlet quality, inlet subcooling and inlet temperature are thermodynamically linked: use only one
of them as an input (the summer-school guidance). The sample therefore keeps outlet quality only.

Limits of use
-------------
These are real measurements with real experimental scatter and source-to-source differences. They
are provided for teaching machine-learning practice. Nothing trained on them is a validated CHF
correlation: CHF prediction for design or safety analysis requires validated methods (such as the
look-up table itself) and the applicable regulatory processes.

Usage
-----
    python3 scripts/prepare_chf_datasets.py --source /path/to/ai4nth-summer-school/datasets
"""

from __future__ import annotations

import argparse
import csv
import os

import numpy as np

RENAME = {
    "Tube Diameter (m)": "tube_diameter_m",
    "Heated Length (m)": "heated_length_m",
    "Pressure (kPa)": "pressure_kpa",
    "Mass Flux (kg/m^2/s)": "mass_flux_kg_m2_s",
    "Outlet Quality": "outlet_quality",
    "Inlet Subcooling (kJ/kg)": "inlet_subcooling_kj_kg",
    "Inlet Temperature (degreeC )": "inlet_temperature_c",
    "CHF (kW/m^2)": "chf_kw_m2",
    "Reference name": "source",
}
FULL_COLUMNS = ["tube_diameter_m", "heated_length_m", "pressure_kpa", "mass_flux_kg_m2_s", "outlet_quality",
                "inlet_subcooling_kj_kg", "inlet_temperature_c", "chf_kw_m2", "source"]
SAMPLE_COLUMNS = ["tube_diameter_m", "heated_length_m", "pressure_kpa", "mass_flux_kg_m2_s", "outlet_quality",
                  "chf_kw_m2", "source"]
SAMPLE_ROWS = 2500
SEED = 42
# The three held-out laboratories: source file -> committed file.
UNSEEN = {"chf_OOD_Kim2000.csv": "chf_unseen_lab_kim2000.csv",
          "chf_OOD_Lee1966.csv": "chf_unseen_lab_lee1966.csv",
          "chf_OOD_Peterlongo1966.csv": "chf_unseen_lab_peterlongo1966.csv"}
INPUTS = ["tube_diameter_m", "heated_length_m", "pressure_kpa", "mass_flux_kg_m2_s", "outlet_quality"]
DUPLICATE_KEY = INPUTS + ["chf_kw_m2"]


def read(path):
    with open(path, newline="", encoding="utf-8-sig") as fh:
        rows = list(csv.DictReader(fh))
    out = []
    for row in rows:
        renamed = {RENAME[k]: v.strip() for k, v in row.items() if k in RENAME}
        missing = [c for c in FULL_COLUMNS if c not in renamed]
        if missing:
            raise ValueError(f"{os.path.basename(path)}: missing columns {missing}")
        out.append(renamed)
    return out


def write(path, rows, columns):
    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
    with open(path, "w", newline="", encoding="utf-8") as fh:
        writer = csv.writer(fh, lineterminator="\n")
        writer.writerow(columns)
        for row in rows:
            writer.writerow([row[c] for c in columns])


def sample(rows, n=SAMPLE_ROWS, seed=SEED):
    idx = np.random.default_rng(seed).choice(len(rows), size=n, replace=False)
    return [rows[i] for i in sorted(idx)]


def drop_duplicates(rows):
    """Remove rows whose five inputs and CHF repeat an earlier row (the first is kept)."""
    seen, out = set(), []
    for row in rows:
        key = tuple(float(row[c]) for c in DUPLICATE_KEY)
        if key not in seen:
            seen.add(key)
            out.append(row)
    return out


def main():
    here = os.path.dirname(os.path.abspath(__file__))
    parser = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    parser.add_argument("--source", required=True, help="the summer school's datasets/ folder")
    parser.add_argument("--out", default=os.path.normpath(os.path.join(here, "..", "examples")))
    args = parser.parse_args()

    unseen = {dst: drop_duplicates(read(os.path.join(args.source, src))) for src, dst in UNSEEN.items()}
    held_out_sources = {row["source"] for rows in unseen.values() for row in rows}
    everything = read(os.path.join(args.source, "chf_ong.csv"))
    pool = [row for row in everything if row["source"] not in held_out_sources]
    full = drop_duplicates(pool)
    write(os.path.join(args.out, "chf_full.csv"), full, FULL_COLUMNS)
    write(os.path.join(args.out, "chf_sample.csv"), sample(full), SAMPLE_COLUMNS)
    for dst, rows in unseen.items():
        write(os.path.join(args.out, dst), rows, FULL_COLUMNS)
    print(f"Wrote chf_full.csv ({len(full)} rows from {len({r['source'] for r in full})} sources; "
          f"{len(everything) - len(pool)} rows of held-out laboratories and {len(pool) - len(full)} duplicate rows removed), "
          f"chf_sample.csv ({SAMPLE_ROWS} rows, seed {SEED}) and "
          + ", ".join(f"{dst} ({len(rows)} rows)" for dst, rows in unseen.items()) + f" to {args.out}")


if __name__ == "__main__":
    main()
