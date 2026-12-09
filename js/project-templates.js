
(function (global) {
  'use strict';

  const templates = {
    baseline: {
      model: 'linear',
      split: 'random',
      message: 'Baseline regression selected. Upload your CSV, then choose your target and features.'
    },
    nonlinear: {
      model: 'forest',
      split: 'random',
      message: 'Nonlinear process selected. Upload your CSV, then choose your target and features.'
    },
    time: {
      model: 'forest',
      split: 'time',
      message: 'Chronological data split selected. Upload your CSV, then choose your target, features and time column.'
    },
    source: {
      model: 'linear',
      split: 'source',
      message: 'Multiple-source experiments selected. Upload your CSV, then choose your target, features and source column.'
    }
  };

  function applyTemplate(name) {
    const template = templates[name];
    const status = document.getElementById('projectTemplateStatus');
    const model = template &&
      document.querySelector(`input[name="modelType"][value="${template.model}"]`);
    const split = document.getElementById('splitStrategy');

    if (!status) return;

    if (!template || !model || !split ||
        !Array.from(split.options).some(option => option.value === template.split)) {
      status.textContent = 'This template could not be applied because a required project control is unavailable.';
      return;
    }

    model.checked = true;
    model.dispatchEvent(new Event('change', { bubbles: true }));

    split.value = template.split;
    split.dispatchEvent(new Event('change', { bubbles: true }));

    status.textContent = template.message;
  }

  function init() {
    document.querySelectorAll('[data-project-template]').forEach(button => {
      button.addEventListener('click', () => {
        applyTemplate(button.dataset.projectTemplate);
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }

  global.EMSProjectTemplates = Object.freeze({ applyTemplate });
})(window);
