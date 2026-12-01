# Related tools: what exists, how it compares, what to learn from it

**For developers and contributors.** This is the landscape of tools that are similar or relevant to Engineering ML
Studio. It records what each one does, how it differs from this tool, what is worth learning from it, and how well
each fact is supported. Users get a shorter version: the *Other free tools* table in *Learn → Beyond this tool*,
and the README section "How it relates to other free tools".

**Last checked: 1 December 2026.** Tools change, so re-check the facts before a release, a talk or a proposal that
relies on them. Then update the date and the evidence column.

## Evidence classes

- **Quoted**: an official page of the tool (documentation, About, pricing, FAQ, repository), with a short
  verbatim quote. These were gathered on 2026-12-01 by a web search (ChatGPT) and recorded with URLs. They were not
  re-opened from the repository session, which had no web access. Spot-check before publishing a detail.
- **Homepage only**: a single general quote from the tool's front page. Fine for saying what kind of tool it is, too
  thin for anything specific.
- **Not found**: searched, with no official page supporting the claim. Kept here so nobody investigates it again.

## How this tool positions itself

Engineering ML Studio claims none of its individual features as new. No-code regression, training without upload,
running in the browser, model comparison and Python examples all exist elsewhere, separately. Its case is the
combination, aimed at engineers learning to carry out a sound regression study, in three steps:

- **Explore** guided lessons on documented engineering data;
- **Learn** the same workflow in Python notebooks;
- apply it to your own data in **Project** mode.

Throughout, models are compared in physical units, prediction intervals report their coverage, and validation
separates new rows from new experiments.

Do not claim:

- that it is the only or the first browser-based, no-upload or no-code ML tool;
- that "no surveyed tool combines…" is evidence of novelty. It describes the roughly fifteen tools below, not the
  field, and is no basis for any intellectual-property claim (ask STFC's IP team).

## The landscape

### Engineering ML Studio, for reference

| | |
|---|---|
| **Category** | No-code regression for engineers: learning and own-data projects |
| **Runs** | In the browser. Calculations stay on the computer; no server, no account. |
| **Your own data** | Yes, a CSV, roughly 30 to 25,000 rows |
| **Regression** | 12 models, with prediction intervals |
| **Guided teaching** | 6 Explore lessons on engineering data, glossary, explainers |
| **Path to code** | 2 Python notebooks that repeat lessons; export of a user's own analysis is planned (WORKPLAN B6) |

### No-code machine learning, desktop applications

| Tool | Runs | Your own data | Regression | What it does well | Main difference from this tool | Evidence |
|---|---|---|---|---|---|---|
| [Orange](https://orangedatamining.com/) (GPL-3.0+) | Desktop. An online version is in development for an education project (DALI4US). | Yes, local; "Orange does not store any data" | Yes. *Test and Score* reports MSE, RMSE, MAE, MAPE, R² and CVRMSE. | Visual workflow canvas. Strong teaching resources. *Cross validation by feature* holds out whole groups. | General-purpose canvas: users assemble their own analysis rather than follow an engineering sequence. Its FAQ says workflows **cannot be exported as Python**. | Quoted: widget catalogue, FAQ, licence, blog |
| [KNIME Analytics Platform](https://www.knime.com/) (GPLv3 + exception) | Desktop, free. Hub services: Personal free; Team from $99/month; Business Hub on request. | Yes | Yes | Large, repeatable data-preparation and analysis workflows | A much broader data platform, not a guided learning path | Quoted: pricing page, "open source story" |
| [JASP](https://jasp-stats.org/) (GPLv2 engine, AGPLv3 desktop) | Desktop (Windows, macOS, Linux, ChromeOS). No official browser version. | Yes | ML module: boosting, decision tree, kNN, neural network, random forest, regularised linear, SVM | Statistics teaching. Holdout evaluation. Prediction on new data. | Statistics-first, no engineering context | Quoted: FAQ, download page, jaspMachineLearning repository |
| [Weka](https://waikato.github.io/weka-wiki/) (GPLv3) | Desktop (Java) | Yes | Yes (numeric-class learners) | Long-established workbench with many algorithms. Cross-validation is the Explorer default. | Algorithm workbench, not guided | Quoted: Weka wiki |
| [jamovi](https://www.jamovi.org/) (AGPL3 / GPL2+) | Desktop. jamovi Cloud runs in the browser, but **"your files are processed on our servers"**. Free Guest tier. | Yes | Built in: correlation, linear and logistic | Shows the **R code** behind every analysis | Classical statistics; no ML regression found in the core | Quoted: cloud, security and features pages, licence |

### In-browser regression that runs on the user's computer

| Tool | Runs | Your own data | Regression | What it does well | Main difference from this tool | Evidence |
|---|---|---|---|---|---|---|
| [SINO GENOMICS regression tool](https://sinogenomics.com/tools/tool_ml_regress.html) | Browser: "files are read and processed on your device, never uploaded". Free, no sign-in. | Yes, a CSV | Linear, ridge, random forest. A separate tool does classification. | Quick, simple, private | One utility in a bioinformatics collection, with no guided workflow. Cross-validation is **not confirmed** by a quote. | Quoted: tool pages |
| [csvfit](https://csvfit.com/) | Browser. Pyodide (WebAssembly) loads scikit-learn in the tab. No accounts, uploads or backend. | Yes, a CSV | **Not confirmed.** The About page says "Current models: KNN". | The same architecture idea as running real scikit-learn in the browser | A narrow playground | Quoted: About page |
| [JAXSR](https://kitchingroup.cheme.cmu.edu/jaxsr/app/) (John Kitchin, Carnegie Mellon) | Browser. Compiled to WebAssembly; nothing uploaded. | Yes, spreadsheet or CSV | Symbolic regression: discovers an interpretable equation | **Exports a Python script that reproduces the fit**: the only verified no-code-to-Python export found | Specialised in equation discovery | Quoted: app page, repository README |

### Machine-learning learning tools

| Tool | Runs | Your own data | Regression | What it does well | Main difference from this tool | Evidence |
|---|---|---|---|---|---|---|
| [Interactive ML](https://www.interactive-ml.com/) | Browser | Not found | Concept demonstrations: linear, ridge/lasso, polynomial; also classification, clustering, k-fold cross-validation | "Adjust parameters, see real-time results, and build intuition for ML algorithms" | Visualises algorithms on demonstration data. No own-data workflow or path to code found. Closest comparator for **Explore** only. | Homepage only |
| [Google Teachable Machine](https://teachablemachine.withgoogle.com/) | Browser; can run on the device | Yes: images, sounds, poses | No: classification | "No expertise or coding". Very short gather → train → export loop. Exported models can be used elsewhere. | Image, sound and pose classification, not tables of measurements | Homepage only |

### Infrastructure and repositories (complementary, not competitors)

| Tool | What it is | Relevance to this tool | Evidence |
|---|---|---|---|
| [OpenML](https://www.openml.org/) | Online repository of datasets, tasks, train/test splits, pipelines and results, with Python, R and Java APIs | Standardised tasks and splits are a model for making an analysis reproducible. A possible source of benchmark datasets. Users upload and share, the opposite of this tool's local-only model. | Homepage only (About page and docs) |
| [TensorFlow](https://www.tensorflow.org/) / TensorFlow.js | A programming framework, "an end-to-end platform for machine learning". TensorFlow.js runs models in browsers. | Infrastructure: what tools like this could be built on. This tool uses no ML library (guardrail 2). | Homepage only |

### Checked and not found

- **Kanaries "ML tools"** (regression or classification calculators): not on Kanaries' official pages, which list
  visualisation products (Graphic Walker, PyGWalker, and others). Do not cite.
- **csvfit as a multi-model regression tool**: its About page lists KNN only.

## Ideas worth learning from

| From | Idea | Where it could go here |
|---|---|---|
| JAXSR; jamovi (R code) | Show or export the code that reproduces the analysis | **WORKPLAN B6**: export a Project analysis as a Python notebook |
| Orange | *Cross validation by feature*: whole groups held out, named in the scoring widget | Already covered by group splits and the CHF laboratory folds; Orange's naming is worth borrowing in explainers |
| Interactive ML | Live sliders with immediate redraws while building intuition | Explore: for example, a slider for tree depth or polynomial degree showing training and test error together |
| Teachable Machine | A very short gather → train → export loop | A "quick start" path in Project mode for a first model in three clicks |
| OpenML | Tasks with fixed, shareable splits | Export the split definition with B6, so a held-out set can be reproduced exactly elsewhere |
| SINO GENOMICS, csvfit | Very light single-purpose pages | A reminder that most first-time users want one answer quickly; keep the first screen of Project mode simple |

These are candidates, not commitments. Anything adopted goes into WORKPLAN with its own decision.
