# Security Policy

## Supported release

Security fixes are made on `main` and published as a new release (see `CHANGELOG.md`); the public site
always serves the latest `main`. Engineering ML Studio is a static web application: it has one build,
served from GitHub Pages or from any web server that serves these files.

## Reporting a vulnerability

Please report suspected vulnerabilities privately through GitHub's *Report a vulnerability*
(Security → Advisories) on the repository, or to the maintainer. Include the version (shown in the
footer), browser, steps to reproduce and the file type involved. Do not attach sensitive datasets;
a small synthetic file that reproduces the problem is enough.

## Security properties of this build

- All processing runs in the browser. There is no server component, account, analytics, remote
  training, cloud storage or upload endpoint.
- Every library is bundled (`vendor/`). The application loads no code from other sites, and its
  Content Security Policy allows scripts and connections from the same site only.
- Nothing is persisted in the browser unless the user switches on *Local recovery* (see `PRIVACY.md`).
- Text from user files (column names, categories, file names) and from imported projects is escaped
  before display; the CSP forbids inline scripts.
- Imports are bounded: file size, CSV rows and columns, JSON depth, node and array counts; duplicate
  CSV headers are rejected.
- Generated CSV files are protected against spreadsheet formula injection.
- `js/frame-guard.js` refuses to render the application inside a frame (clickjacking).
- Model sizes and tuning workloads are bounded.

These are checked by automated tests, notably `tests/trust.spec.js`.

## Approved prediction packages: what is and is not proved

| Property | Provided? |
|---|---|
| **Corruption detection** — accidental damage to the file | **Yes.** A SHA-256 checksum stored in the package, plus embedded self-test predictions. |
| **Integrity against deliberate edits** | **No**, on its own. The checksum is stored inside the package, so anyone who edits the file can recompute it. |
| **Authenticity** — who issued the package | **Only with an organisational signature** checked against a key the deployment trusts (below). The public site configures no trusted keys, so its packages are unsigned and their origin is not verified. |
| **Trusted provenance of the approval** | **No.** Names, roles and decisions in approval records are what the user typed; they are not verified identities. |

The app labels the checksum as corruption detection and shows whether a package is signed.

### Organisational signatures

The app does not create signatures or hold private keys. A deployment may list trusted public keys
(JWK, ECDSA P-256) in `js/build-config.js` under `trustedSigningKeys`. When at least one key is
configured, **every** package must carry a valid signature from one of those keys: unsigned packages,
packages whose signature was removed, and packages edited after signing are all rejected. A public
key embedded in a package is never trusted by itself. Key distribution, rotation, revocation and custody
are the deploying organisation's responsibility.

## Known limits

- Prediction-only mode is a workflow restriction, not authentication or authorisation.
- Anyone who can replace the application's files can also replace its configuration and trusted keys;
  protect the hosting location with ordinary access controls.
- GitHub Pages cannot send HTTP security headers, so the CSP is a `<meta>` tag (which cannot express
  `frame-ancestors`) and clickjacking protection relies on `js/frame-guard.js`.
- The CSP allows inline styles (`style-src 'unsafe-inline'`), used by the charting library.
- Browser memory exhaustion cannot be ruled out completely; the documented limits reduce it.
- Browser extensions, a compromised computer or a compromised host are outside the application's control.

## Security update process

1. Reproduce and classify the issue.
2. Fix it on a branch, with a regression test.
3. Run the full test suite.
4. Publish a new release with release notes (`docs/DEVELOPMENT.md` → "Releasing"), stating whether
   approved packages need to be reissued.
