(function (global) {
  'use strict';
  const VERSION=(global.LRS_BUILD_CONFIG&&global.LRS_BUILD_CONFIG.applicationVersion)||'unknown';
  const KEY='local-regression-studio-recovery-v1';
  // Local recovery is opt-in (decided 2026-11-29, WORKPLAN §8): a snapshot holds fitted models,
  // and some (k-nearest neighbours, Gaussian process) contain training rows. Nothing is saved
  // unless the user switches it on, and switching it off deletes the saved copy.
  const PREFERENCE_KEY='ems-local-recovery-enabled';
  function clone(value){return value==null?value:JSON.parse(JSON.stringify(value));}
  function available(){try{const key='__lrs_test__';global.localStorage.setItem(key,'1');global.localStorage.removeItem(key);return true;}catch(_){return false;}}
  function enabled(){if(!available())return false;return global.localStorage.getItem(PREFERENCE_KEY)==='1';}
  function setEnabled(on){if(!available())return false;if(on){global.localStorage.setItem(PREFERENCE_KEY,'1');}else{global.localStorage.removeItem(PREFERENCE_KEY);clear();}return enabled();}
  function save(snapshot){if(!available())return {saved:false,reason:'Local storage unavailable.'};if(!enabled())return {saved:false,reason:'Local recovery is switched off.'};const envelope={artifactType:'local-regression-recovery',schemaVersion:1,applicationVersion:VERSION,savedAt:new Date().toISOString(),originalCsvIncluded:false,snapshot:clone(snapshot)};global.localStorage.setItem(KEY,JSON.stringify(envelope));return {saved:true,metadata:{savedAt:envelope.savedAt,artifactCount:countArtifacts(snapshot)}};}
  function load(){if(!available())return null;const raw=global.localStorage.getItem(KEY);if(!raw)return null;try{const value=JSON.parse(raw);if(value.artifactType!=='local-regression-recovery'||Number(value.schemaVersion)!==1)return null;return clone(value);}catch(_){return null;}}
  function clear(){if(available())global.localStorage.removeItem(KEY);return true;}
  function metadata(){const value=load();if(!value)return null;return {savedAt:value.savedAt,applicationVersion:value.applicationVersion,artifactCount:countArtifacts(value.snapshot),originalCsvIncluded:false};}
  function countArtifacts(snapshot){const project=snapshot&&snapshot.project;const list=(project&&project.artifacts)||(snapshot&&snapshot.artifacts);return Array.isArray(list)?list.length:(project&&project.artifact?1:0);}
  global.LRSRecovery=Object.freeze({version:VERSION,key:KEY,preferenceKey:PREFERENCE_KEY,available,enabled,setEnabled,save,load,clear,metadata});
})(typeof window !== 'undefined' ? window : globalThis);
