# Threat Model

Scope: the Engineering ML Studio static web application as built from this repository and served from
GitHub Pages or another static host. There is one build; there is no server component.

## Protected assets

- Users' training and prediction data, and data derived from it (project files, recovery copies)
- Fitted models and preprocessing state
- Approved prediction packages and their approval records
- Trusted organisational public keys, where a deployment configures them
- The application files themselves

## Threats and controls

| Threat | Controls | Residual risk |
|---|---|---|
| User data sent to a third party | All processing in the browser; no upload endpoint; no third-party code; CSP limits scripts and connections to the same site (tested) | Browser extensions, a compromised computer or host, or modified copies of the app |
| Training rows inside shared model files | The combination check, which stores up to 2,000 training rows in the model, is off by default; the stage 4 option, stage 6 summary and approved-package summary say that the files contain training rows | Users who switch it on and then share files share those rows |
| User data left on a shared computer | Nothing persisted unless *Local recovery* is switched on; switching it off deletes the copy; copies left by 2026.11.0 are announced at start-up | Downloaded project files contain row values and must be handled as data (see `PRIVACY.md`) |
| Compromised third-party library host | Libraries bundled in `vendor/`; no CDN | A malicious change committed to `vendor/` itself; versions are listed in `SBOM.cdx.json` |
| Malicious or oversized CSV | File, row and column limits; duplicate-header rejection; bounded workloads | Large files within limits can still use a lot of memory |
| Malformed or oversized JSON import | File size, depth, node, array, type and schema checks; checksum on approved packages | New kinds of semantic corruption may need model-specific checks |
| HTML or script injection from file content | Escaping of user-controlled text (tested with a malicious CSV); CSP without inline scripts | Modified copies of the app could weaken the CSP |
| Spreadsheet formula injection in exports | Dangerous exported cells are prefixed with an apostrophe | A user can remove the protection after download |
| Clickjacking | `js/frame-guard.js` refuses to render inside a frame | GitHub Pages cannot send `frame-ancestors` / `X-Frame-Options`; a host that can should add them |
| Edited approved package (e.g. changed approver or model) | Without trusted keys: none against deliberate edits — the checksum only detects accidental damage, and the app says so. With trusted keys: a valid signature is required, so edits and signature removal are rejected (tested) | Deployments without keys must protect packages by other means (access-controlled storage, document management) |
| False identity in approval records | None in the app: names and roles are recorded as typed | Organisational identity and sign-off processes |
| Unauthorised use of the full studio | None: prediction-only mode is a workflow restriction | The app has no authentication |
| Model used outside its scope or after it is stale | Intended and prohibited uses, applicability warnings, review dates, monitoring and revalidation | People can ignore warnings |

## Trust boundaries

The browser, operating system, hosting service, installed extensions and any organisational identity
system are outside the application's control. The application assumes its own files and any configured
trusted keys have not been replaced by someone with write access to the hosting location.
