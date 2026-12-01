# Engineering ML Studio

**Machine learning for engineers, in your browser.** Learn how regression models work with guided
engineering examples, then apply them to your own data — with nothing to install, and without your data
ever leaving your computer.

**Try it: <https://weiwangstfc.github.io/engineering-ml-studio/>** · Version **2026.11.1** ·
[What's new](CHANGELOG.md)

## What you can do

- **Explore** — six guided lessons, from a first model to real measured data: pipe pressure drop, steel
  yield strength, convective cooling, orifice flow, a deliberately hard nonlinear problem, and critical heat
  flux measured in over fifty experiments. Each lesson explains the problem, trains and compares models, and
  interprets the result in engineering terms. No data or code needed.
- **Learn** — the same work in Python notebooks (Google Colab or local Jupyter), how to prepare your own
  data, and what to use for problems beyond this tool.
- **Project** — model your own CSV in six guided stages: load and check the data, choose inputs and the
  quantity to predict, prepare the data, choose and train models, evaluate the results, then predict and
  monitor. Twelve regression models, from linear regression and polynomial response surfaces to random
  forests, Gaussian processes and neural networks, with prediction intervals, model comparison, a methods
  summary for reports, and optional approval tools for operational use.

## Is it right for my problem?

It fits when you want to predict **one number** — a pressure drop, a strength, a temperature — from a
**table of measurements** (one row per test, specimen or simulation run), with roughly 30 to 25,000 rows.
It is not designed for predicting categories, forecasting over time, images or signals, or whole fields;
the in-app *Learn → Beyond this tool* page suggests what to use instead.

## How it relates to other free tools

Free tools already offer much of what is here, separately. [Orange](https://orangedatamining.com/),
[KNIME](https://www.knime.com/), [JASP](https://jasp-stats.org/) and
[Weka](https://waikato.github.io/weka-wiki/) are established desktop applications for machine learning
without code, with model comparison and cross-validation (Orange can hold out whole groups). Some tools
also train in the browser without uploading data, such as the
[SINO GENOMICS regression tool](https://sinogenomics.com/tools/tool_ml_regress.html) (linear, ridge and
random-forest regression) and [JAXSR](https://kitchingroup.cheme.cmu.edu/jaxsr/app/) (symbolic
regression, with a Python export).

Engineering ML Studio claims none of these features as new. What it brings together is aimed at engineers
learning to carry out a sound regression study, in three steps: **Explore** guided lessons on documented
engineering data, **Learn** the same workflow in Python notebooks, then apply it to your own data in
**Project** mode — throughout with models compared in physical units, prediction intervals with their
coverage reported, and validation that separates new rows from new experiments. The in-app
*Learn → Beyond this tool* page says when another tool is the better choice. (Descriptions checked against
each tool's own website on 1 December 2026.) For contributors, [`docs/RELATED_TOOLS.md`](docs/RELATED_TOOLS.md)
compares a wider set of tools, including machine-learning learning tools, and what this project can learn
from them.

## Your data stays on your computer

All calculations run in your browser. There is no server, no account, no analytics and no upload, and
the app loads no code from other sites, so once open it works offline. Nothing is kept in your browser
after you close the page unless you switch on *Local recovery*. Details: [`PRIVACY.md`](PRIVACY.md).

## Getting started

Open the [online version](https://weiwangstfc.github.io/engineering-ml-studio/), or run it locally. It is
a static site, so serve it over HTTP from the repository root:

```bash
python3 -m http.server 8000
# then open http://127.0.0.1:8000/
```

The **Help** button in the app opens the [user guide](docs/html/user-guide.html) at the right place, and
**Glossary** explains the terms used.

## Important: not for safety-critical use

Engineering ML Studio is not a validated, certified or independently verified engineering tool. Use it for
learning, exploration and non-critical work, and always verify results independently before relying on
them.

## Documentation

**For users**
- [User guide](docs/html/user-guide.html) — also available from **Help** in the app
- [Example datasets](examples/README.md) — what each dataset is, where it comes from and how it was made
- [Python notebooks](notebooks/README.md)
- [Changelog](CHANGELOG.md)

**For contributors**
- [Work plan](docs/WORKPLAN.md) — current status, open decisions and the prioritised task list; start here
- [Development](docs/DEVELOPMENT.md) — running locally, tests, asset versions and releasing
- [Contributing](CONTRIBUTING.md) · [Governance](GOVERNANCE.md) · [Security](SECURITY.md) · [Roadmap](ROADMAP.md)
- [Course Materials and Repository Boundary](docs/COURSE_MATERIALS.md) — what belongs in this repository
- [Audit remediation](docs/AUDIT_REMEDIATION.md) — the 2026-11-29 independent audit, finding by finding
- [Documentation index](docs/README.md) — which documents are current and which are historical records

Every push to `main` that passes the tests publishes the site to GitHub Pages
([`pages.yml`](.github/workflows/pages.yml)); there is no build step.

## Licence

Engineering ML Studio is released under the **Apache License, Version 2.0** ([`LICENSE`](LICENSE)). You may
use, modify and redistribute it, including commercially, provided you keep the licence, the copyright
notices and the [`NOTICE`](NOTICE) file, and state what you changed.

The licence does not cover:

- **the name and logo** — "Engineering ML Studio" identifies the project and its official training and
  certification (Apache-2.0 section 6); forks are welcome under a different name;
- **training course materials** — curricula, exercises, solutions and assessments for courses run on this
  platform are held separately and are not part of this repository.

## Acknowledgements

Engineering ML Studio is led and maintained by Wei Wang at the Science and Technology Facilities Council
(STFC). Copyright in Engineering ML Studio's own contributions is held by UK Research and Innovation (UKRI).

Its modelling engine builds on Local Regression Studio by Yu Duan, used under the MIT licence; those
notices are kept in [`LICENSES.txt`](LICENSES.txt) and [`NOTICE.md`](NOTICE.md). The critical heat flux data
come from the U.S. Nuclear Regulatory Commission CHF database (CC0-1.0).
