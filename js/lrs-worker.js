'use strict';
self.window = self;
// Carry the page's ?v= on, so a new release never runs with a cached old copy.
importScripts(`./build-config.js${self.location.search}`, `./platform-core.js${self.location.search}`);

const cancelled = new Set(), active = new Set();

// D3b: the training job (js/training-job.js) runs here, off the main thread. The engine modules are
// loaded on the first job only, in the same order as js/bootstrap.js loads them on the page.
let trainingLoaded = false;
function loadTraining() {
  if (trainingLoaded) return;
  importScripts(...['ml-core.js', 'advanced-core.js', 'modelling-core.js', 'response-surface-core.js', 'validation-core.js', 'training-job.js']
    .map(file => `./${file}${self.location.search}`));
  trainingLoaded = true;
}

self.onmessage = async event => {
  const message = event.data || {};
  const requestId = message.requestId;
  if (message.type === 'CANCEL') {
    if (requestId && active.has(requestId)) cancelled.add(requestId);   // ignore CANCELs for finished requests
    return;
  }
  active.add(requestId);
  try {
    let result;
    if (message.type === 'PING') {
      result = { ok:true, workerVersion:'1.0.11', platformVersion:self.LRSPlatform.version };
    } else if (message.type === 'FINGERPRINT_TEXT') {
      if (cancelled.has(requestId)) throw new Error('Operation cancelled.');
      result = await self.LRSPlatform.fingerprintText(message.payload && message.payload.text);
      if (cancelled.has(requestId)) throw new Error('Operation cancelled.');
    } else if (message.type === 'MODEL_CAPABILITIES') {
      result = self.LRSPlatform.modelDefinitions;
    } else if (message.type === 'TRAIN_JOB') {
      loadTraining();
      // Progress at most every 100 ms, so reporting never becomes a cost of its own.
      let last = 0, lastText = null;
      const progress = (value, text) => {
        const now = Date.now();
        if (now - last < 100 && value < 1 && text === lastText) return;   // a new stage is always reported
        last = now; lastText = text;
        self.postMessage({ type:'PROGRESS', requestId, progress:value, message:text });
      };
      // Cancellation is cooperative: CANCEL messages are processed at the trainers' existing yields.
      const started = Date.now();
      result = await self.EMSTrainingJob.computeTraining(message.payload.job, { progress, isCancelled: () => cancelled.has(requestId) });
      result.timing = { computeMs: Date.now() - started };   // measured in the worker; the page adds transfer time
    } else {
      throw new Error(`Unsupported worker operation: ${message.type}`);
    }
    self.postMessage({ type:'RESULT', requestId, result });
  } catch (error) {
    // 'job': the computation itself failed (e.g. a model limit) — show it. 'infrastructure': the worker
    // could not do the job (e.g. a result that cannot be copied) — the page falls back to the main thread.
    const kind = error && (error.name === 'DataCloneError' || error.name === 'NetworkError') ? 'infrastructure' : 'job';
    self.postMessage({ type:'ERROR', requestId, kind, error:error && error.message ? error.message : String(error) });
  } finally {
    cancelled.delete(requestId); active.delete(requestId);
  }
};
