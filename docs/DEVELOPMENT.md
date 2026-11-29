# Development and local-run guide — Engineering ML Studio

This guide describes how to run Engineering ML Studio locally and how to run the automated
tests, and how to release. There is no build step and no framework: the repository root is the site.

## What this application is (and is not)

- **A pure client-side static web application.** All HTML, CSS, and JavaScript are served as-is.
- **No build system, no bundler, no framework, no transpilation.** The browser loads the source
  files directly; there is nothing to "compile".
- **No runtime npm dependencies.** The `package.json` in this repository exists **only** for local
  development and automated testing (Playwright). The shipped application uses none of it.
- **No backend.** Data preparation, training, and prediction all run in the browser. No data is
  uploaded; there are no accounts or telemetry.

## Prerequisites

| Purpose | Requirement | Notes |
| --- | --- | --- |
| Run the app | A modern Chromium- or Firefox-based browser | The app uses Web Workers and dynamic script loading. |
| Serve the app | Python 3 (any 3.x) | Used only as a static file server. Verified with Python 3.12. |
| Run the tests (optional) | Node.js 18+ and npm | Verified with Node 18.19.1 / npm 9.2.0. Test tooling only. |

> **Why a server is required.** The app is loaded over `http://`, not `file://`. It creates a Web
> Worker (`new Worker('./js/lrs-worker.js')`) and loads its modules with dynamic `<script>`
> injection; browsers block both under the `file://` scheme. Opening `index.html` directly will not
> work — always serve it over HTTP.

## Run the application locally

From the repository root:

```bash
python3 -m http.server 8000
```

Then open:

```
http://127.0.0.1:8000
```

Every library is bundled under `vendor/`, so the app makes no request to any other site. (Older
instructions add `?localOnly=1` to the address; it is still accepted and changes nothing.)

A shortcut is also provided:

```bash
npm run serve      # same as: python3 -m http.server 8000
```

**Stop the server** with `Ctrl+C` in the terminal running it.

Any static file server works (e.g. `npx http-server`, `php -S`); Python is used here only because
it is universally available and requires no installation.

## Releasing

Engineering ML Studio uses calendar versioning, `YYYY.MM.PATCH` (decided 2026-11-28, WORKPLAN §8). At run time the
version comes from one place, `applicationVersion` in `js/build-config.js`: the app, the worker, saved files and
reports read it from there. Static files cannot read it, so the steps below also set it by hand in the places that
state it; `tests/release.spec.js` fails if any of them disagree.

To cut a release:

1. Set `applicationVersion` (and `buildId`) in `js/build-config.js`.
2. Set the same value in `package.json` and `package-lock.json` (`version`, and `packages[""].version`).
3. Set every `?v=` in `index.html` to the same value (see "Asset versions" below).
4. Update the version in the bundled help: the `data-doc-version` spans in `docs/html/*.html`, the
   "Version" line at the top of `docs/html/user-guide.html`, every `help.css?v=` in `docs/html/*.html`, and the
   `?v=` on links between help pages (the app's own Help links take the version automatically).
5. Update `SBOM.cdx.json` (metadata component version, timestamp, BOM `version`) and check it lists what ships.
6. Add the release to `CHANGELOG.md`.
7. Run both test suites. `tests/release.spec.js` fails if any of the places above disagree.
8. Merge to `main` and wait for the `tests` workflow to pass (GitHub Pages deploys only after it does), then
   tag and publish: `git tag -a vYYYY.MM.PATCH -m "Engineering ML Studio YYYY.MM.PATCH"`,
   `git push origin vYYYY.MM.PATCH`, and create a GitHub release from the tag with the changelog entry.

Saved-file schema versions (`MODEL_SCHEMA_VERSION`, `PROJECT_SCHEMA_VERSION` in `js/platform-core.js`) change only
when the file format changes, never just because of a release.

## Asset versions (cache-busting)

Browsers keep CSS and JavaScript in their cache and may reuse an old copy without asking the
server. Every stylesheet and script in `index.html` therefore carries a version query
(`?v=` followed by the release version, e.g. `?v=2026.11.1`), and `js/bootstrap.js` passes its own `?v=` on to every first-party script it loads.
**Whenever you change any file under `css/` or `js/`, bump every `?v=` in `index.html` to the same
new value.** Without the bump, returning users can run a mix of old and new code — for example an
old `bootstrap.js` that never loads a newly added module. A smoke test fails if any first-party
script is requested without the current version.

## Recommended classroom setting

For teaching sessions where internet access is unreliable or unavailable, run the app locally:

```text
http://127.0.0.1:8000/
```

Before the session:

1. Ensure the repository and its bundled `vendor/` libraries are available on each computer.
2. Start the application locally from the repository root using `python3 -m http.server 8000` or `npm run serve`.
3. Open the local URL in the browser.
4. Check that the runtime status displays **Offline mode** and that the bundled libraries are loaded locally.

The application is served from the computer itself, so an external internet connection is not required once the repository is available locally. Keep the local server running for the duration of the session.

On shared classroom computers, leave *Local recovery* off (the default), so that no student's work is kept in the browser.

## Local-only data handling (confirmed)

All processing happens in your browser. The app loads only the libraries bundled under `vendor/`
and makes no external network requests. This is asserted by the automated tests: `tests/trust.spec.js`
opens the app at its default address (without `?localOnly=1`) and fails if any request leaves the
site while loading a dataset and training a model, or if anything is written to browser storage
while *Local recovery* is off.

## Run the automated tests

The tests use [Playwright](https://playwright.dev/) to drive the real application in a headless
browser. They are the reproducible baseline for current behaviour.

First-time setup (installs the dev tooling and a pinned Chromium build):

```bash
npm install
npx playwright install chromium
```

Run all tests:

```bash
npm test
```

Useful variants:

```bash
npm run test:headed     # watch the browser drive the app
npm run test:report     # open the last HTML report (after a CI-style run)
```

The Playwright config (`playwright.config.js`) automatically starts the Python static server on
port 8000 before the tests and reuses an already-running one during local development. To use a
different port, set `EMS_TEST_PORT`.

Test layout:

- `tests/smoke.spec.js` — end-to-end smoke tests of the current workflow (load data → select
  target & features → train → view metrics), plus a check that no data leaves the browser.
- `tests/unit.spec.js` — focused unit tests of the inherited ML core (`window.MLCore`), run inside
  the browser via `page.evaluate` because the modules bind to the global `window` and are not
  importable in Node.
- `tests/explore.spec.js` — the landing page, navigation, and the problem-led Explore workflow,
  including the Phase 2 **Learn** route and the Explore "Continue in Python" call to action.

### Python tests (dataset generator + teaching notebook)

The synthetic-dataset generator and the Phase 2 "Learn the Code" notebook have their own Python
tests, run with the standard-library test runner:

```bash
python -m unittest discover -s tests -p "test_*.py" -v
```

- `tests/test_pipe_dataset.py` — properties of the generated pressure-drop CSV. Needs only `numpy`.
- `tests/test_notebook_structure.py` — static checks on `notebooks/pipe_pressure_drop.ipynb`
  (valid, output-free, expected sections, seed, model names, units, disclaimers). Standard-library
  only, so it runs anywhere.
- `tests/test_notebook_execution.py` — executes the notebook end-to-end **offline** (from the
  committed CSV) and checks the metric ranges, model ranking, and engineering checks. It **skips
  cleanly** if the notebook runtime tooling is absent; to run it, install the notebook dependencies
  plus `nbclient`/`nbconvert`/`nbformat`/`ipykernel` (see `notebooks/requirements.txt`).

Both suites (browser and Python) run in CI; see `.github/workflows/test.yml`.

## Deployment (current)

The current deployment model is a **static website**, published to GitHub Pages at
<https://weiwangstfc.github.io/engineering-ml-studio/> by `.github/workflows/pages.yml`. The
workflow runs on every push to `main` (and on demand from the Actions tab), uploads the
checked-out repository root as the Pages artifact and deploys it. There is no build step and no
build artifact to produce: the repository root *is* the site (`.nojekyll` stops Jekyll
processing).

The repository must have **Settings → Pages → Build and deployment → Source: "GitHub Actions"**
selected for the workflow to publish.

The site is served from the `/engineering-ml-studio/` sub-path, so every asset reference must
stay relative (`./css/app.css`, `./js/lrs-worker.js`); a root-absolute `/css/...` would 404.

### Security headers on a static host

GitHub Pages serves files only — it cannot set custom response headers. That matters for one
directive in particular: **`frame-ancestors` works only as an HTTP header and is ignored in a
`<meta>` CSP**, so it is deliberately not listed in `index.html`. Clickjacking is instead handled
by `js/frame-guard.js`, which runs first in `<head>` and refuses to render the application inside a
frame. It is covered by tests 10 and 11 in `tests/smoke.spec.js`.

If the site ever moves to a host that can set headers (or sits behind a CDN or reverse proxy that
can), add `Content-Security-Policy: frame-ancestors 'none'` and `X-Frame-Options: DENY` there and
keep the script as a second layer.

Deploying elsewhere only requires serving the repository's static files from any web server or
static host.

The **primary supported distribution is this browser-based static web app.** The original Local
Regression Studio documentation mentioned packaged "editions" and per-OS launcher scripts; those
are **not part of this repository** and are not a current feature (see
[`../ROADMAP.md`](../ROADMAP.md)).

## What not to change in this stage

Per the current project stage, this baseline work must **not**:

- redesign the interface or change user-facing functionality;
- add a frontend framework, bundler, or build step;
- add runtime dependencies or server-side compute;
- modify the example datasets or `LICENSES.txt`.

See [`BASELINE_BEHAVIOUR.md`](BASELINE_BEHAVIOUR.md) for the behaviour these tests protect.
