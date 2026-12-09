(function () {
  'use strict';
  // Every library ships with the application (vendor/), and the app never loads code from
  // another site (decided 2026-11-29 after the independent audit; WORKPLAN §8). The old
  // `?localOnly=1` address still works: it is simply what always happens now.
  const timeoutMs = 15000;
  window.__dependencyStatus = { modeRequested: 'local-only', libraries: {} };

  // Cache-busting: pass this file's own ?v= (set in index.html) on to every first-party
  // script, so a version bump makes browsers fetch fresh copies instead of reusing stale
  // ones from cache. Without it, a cached old bootstrap.js can skip newly added modules.
  const ASSET_VERSION = (() => {
    try { return new URL(document.currentScript.src).searchParams.get('v') || ''; } catch (_) { return ''; }
  })();
  function versioned(url) {
    return ASSET_VERSION && (url.startsWith('./js/') || url.startsWith('./vendor/')) ? `${url}?v=${encodeURIComponent(ASSET_VERSION)}` : url;
  }

  function loadScript(url, expectedGlobal, timeout) {
    url = versioned(url);
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      let settled = false;
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        script.remove();
        reject(new Error(`Timed out loading ${url}`));
      }, timeout || timeoutMs);
      script.src = url;
      script.async = true;
      script.onload = () => {
        if (settled) return;
        clearTimeout(timer);
        if (expectedGlobal && typeof window[expectedGlobal] === 'undefined') {
          settled = true;
          reject(new Error(`${expectedGlobal} was not available after loading ${url}`));
          return;
        }
        settled = true;
        resolve(url);
      };
      script.onerror = () => {
        if (settled) return;
        clearTimeout(timer);
        settled = true;
        script.remove();
        reject(new Error(`Failed to load ${url}`));
      };
      document.head.appendChild(script);
    });
  }

  async function loadLibrary(name, url, expectedGlobal, version) {
    await loadScript(url, expectedGlobal);
    window.__dependencyStatus.libraries[name] = { source: 'local', version };
  }

  async function boot() {
    try {
      await Promise.all([
        loadLibrary('csv', './vendor/csv-parser-lite.js', 'CSVLite', 'CSV Lite'),
        loadLibrary('plotly', './vendor/plotly-3.3.1.min.js', 'Plotly', 'Plotly 3.3.1')
      ]);
      window.CSVEngine = {
        name: 'CSV Lite local parser',
        parse: (text, options) => window.CSVLite.parse(text, options),
        unparse: (data, options) => window.CSVLite.unparse(data, options)
      };
      await loadScript('./js/ml-core.js', 'MLCore', 15000);
      await loadScript('./js/advanced-core.js', 'AdvancedML', 15000);
      await loadScript('./js/modelling-core.js', 'ExpandedModelling', 15000);
      // Polynomial response surface (added 2026-11-27, WORKPLAN §8 Decided).
      await loadScript('./js/response-surface-core.js', 'ResponseSurface', 15000);
      await loadScript('./js/platform-core.js', 'LRSPlatform', 15000);
      await loadScript('./js/worker-client.js', 'LRSWorkerClient', 15000);
      await loadScript('./js/comparison-core.js', 'LRSComparison', 15000);
      await loadScript('./js/security-core.js', 'LRSSecurity', 15000);
      await loadScript('./js/csv-diagnostics.js', 'LRSCsvDiagnostics', 15000);
      await loadScript('./js/governance-core.js', 'LRSGovernance', 15000);
      await loadScript('./js/recovery-core.js', 'LRSRecovery', 15000);
      await loadScript('./js/validation-core.js', 'LRSValidation', 15000);
      await loadScript('./js/approval-core.js', 'LRSApproval', 15000);
      // D3b: the compute part of a Train click, shared by the main thread and the training worker.
      await loadScript('./js/training-job.js', 'EMSTrainingJob', 15000);
      await loadScript('./js/app.js', 'LocalRegressionApp', 15000);
      // Phase 1: mode/router layer + Explore controller (built on the modules above).
      await loadScript('./js/modes.js', 'EMSModes', 15000);
      await loadScript('./js/explore.js', 'EMSExplore', 15000);
      // Phase 3: Project-mode six-stage presentation shell (thin navigation layer).
      await loadScript('./js/project-shell.js', 'EMSProjectShell', 15000);
      // Presentation-only explanations for the Project-mode settings.
      await loadScript('./js/project-guidance.js', 'EMSProjectGuidance', 15000);
      await loadScript('./js/project-templates.js', 'EMSProjectTemplates', 15000);
      // Read-only file check after upload: explains layout problems (WORKPLAN C1).
      await loadScript('./js/file-check.js', 'EMSFileCheck', 15000);
    } catch (error) {
      const region = document.getElementById('alertRegion');
      if (region) region.innerHTML = `<div class="alert error"><strong>Application startup failed.</strong><br>${escapeHtml(error.message)}</div>`;
      const status = document.getElementById('runtimeMode');
      if (status) status.textContent = 'Startup failed';
      console.error(error);
    }
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>'"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', "'":'&#39;', '"':'&quot;' }[c]));
  }
  boot();
})();
