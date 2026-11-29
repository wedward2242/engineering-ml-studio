# Privacy

Engineering ML Studio runs entirely in your web browser. This page describes what the application does
with your data. It applies to the public site (<https://weiwangstfc.github.io/engineering-ml-studio/>)
and to any copy served from these files.

## Where your data is processed

Reading your CSV file, preparing data, training, evaluation, prediction and monitoring all happen in
the browser tab on your own computer. The application has no server component: no account, no
analytics or tracking, no cloud storage, no remote training and no upload endpoint. Your file is
never sent anywhere.

## Network requests

The page and every library it uses (Plotly for charts, CSV Lite for reading files) are loaded from
the same site the page comes from. The application makes **no request to any other site**, and its
Content Security Policy forbids scripts and connections to other sites. Once the page has loaded it
keeps working without a network connection. (This is checked by an automated test, `tests/trust.spec.js`.)

Opening the page is an ordinary web request. The host (GitHub Pages for the public site) receives
the usual request information, such as your IP address and browser type, as for any website. It never
receives your data files, which are read locally.

Links open other sites only when you click them: the Python notebooks (Google Colab, GitHub) and *Report issue / Feedback* in the footer (this project's GitHub issues).

## What is stored in your browser

By default **nothing** from your project is kept after you close or reload the page: data and results
live only in the tab's memory.

**Local recovery** (footer → *Local recovery*) is off unless you switch it on.

- **What:** a copy of your current project — settings, fitted models, results, approval and monitoring
  records. It is not a copy of your CSV file, but it does contain your data in another form: the
  results keep, for every training, validation and test row, the values of the inputs and target you
  used (plus any source, regime or time column used for splitting), so that the result plots can be
  redrawn. Some fitted models also contain training rows (k-nearest neighbours stores them all; a
  Gaussian process stores the rows it was fitted on).
- **Where:** this browser's local storage for this site, on this computer and browser profile only.
  On the public site, local storage is shared with other sites under `weiwangstfc.github.io`.
- **When:** after each successful training run, approval, monitoring check or project restoration,
  while the setting is on.
- **How to delete it:** switch *Local recovery* off (this deletes the saved copy), press *Discard
  snapshot*, or clear this site's data in your browser settings.

Leave it off on shared or public computers.

Release 2026.11.0 saved this copy automatically. If such a copy is still in your browser, the
application says so when it opens and offers to restore or delete it; it is not deleted silently,
because it may hold work you want back.

## Combination check (off unless you switch it on)

Stage 6 checks each input of a new row against its training range. To also catch new *combinations* of
conditions, you can switch on *Check predictions for new combinations of conditions* in stage 4 before
training. The model then keeps a **reference sample of up to 2,000 training rows** — the numeric input values,
not the target — and compares new rows with it. The sample is part of the model: it is saved in project files,
model files, approved packages and recovery copies, so anyone you share those files with can read those
training rows. It is off by default. To remove it, switch it off and retrain, then delete earlier experiments that still
carry it; files already shared cannot be recalled.

## Files you download

Files are written only when you ask.

| File | Contains your data rows? |
|---|---|
| Project (`.mlproject`) | **Yes.** Like a recovery copy, it keeps every row's values for the inputs and target you used, with predictions and residuals. |
| Model (`.mlmodel`) and approved package (`.mlpredict`) | Per-row results are removed. A k-nearest-neighbours or Gaussian-process model still contains training rows; models with calibrated (split-conformal) intervals hold the sorted sizes of their validation errors, without the rows they came from; an approved package also holds three example input rows used as self-tests. **If you switch on the combination check (stage 4), every one of these files also contains a reference sample of up to 2,000 training rows (their numeric input values).** |
| Reports and CSV exports | What the export shows: for example predictions for the rows you uploaded. |

All of them can also reveal information through feature names, value ranges, categories,
coefficients, approval notes and monitoring results. Store and share them as you would the data itself.
