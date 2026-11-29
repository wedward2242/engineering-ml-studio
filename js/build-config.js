window.LRS_BUILD_CONFIG = Object.freeze({
  // The Engineering ML Studio release version: the single source of truth (WORKPLAN F1).
  // Calendar versioning YYYY.MM.PATCH. See CHANGELOG.md and docs/DEVELOPMENT.md "Releasing".
  applicationVersion:'2026.11.1',
  // The inherited Local Regression Studio engine the platform is built on (provenance only).
  engineVersion:'1.0.11',
  buildId:'2026.11.1',
  edition:'full-studio',
  // Every library is bundled; the app loads no code from other sites (WORKPLAN §8, 2026-11-29).
  networkPolicy:'local-only',
  forcePredictionOnly:false,
  forceLocalOnly:true,
  trustedSigningKeys:Object.freeze({})
});
