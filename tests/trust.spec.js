// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 UK Research and Innovation (UKRI)
//
// Workstream A of the 2026-11-29 audit remediation (docs/AUDIT_REMEDIATION.md): privacy,
// security and trust. Each test reproduces an audit finding against the real application.
//
// Unlike the other suites, the default-loading tests open the app WITHOUT `?localOnly=1`:
// the audit found that every test used that flag, so the default path was never tested.

const { test, expect } = require('@playwright/test');
const path = require('path');
const { webcrypto } = require('crypto');

const PIPE_CSV = path.join(__dirname, '..', 'examples', 'pipe_pressure_drop_sample.csv');
const RECOVERY_KEY = 'local-regression-studio-recovery-v1';

async function openApp(page, url = '/') {
  await page.goto(url);
  await page.waitForFunction(() => !!(window.LocalRegressionApp && window.EMSModes && window.EMSProjectShell));
}

async function trainPipe(page) {
  await page.locator('.top-nav [data-nav="project"]').click();
  await page.setInputFiles('#csvFile', PIPE_CSV);
  await expect(page.locator('#targetColumn option', { hasText: 'pressure_drop_kpa' })).toHaveCount(1);
  await page.evaluate(() => window.EMSProjectShell.goToPanel('step-features'));
  await page.selectOption('#targetColumn', 'pressure_drop_kpa');
  await page.click('#autoFeaturesBtn');
  await page.evaluate(() => window.EMSProjectShell.goToPanel('step-split'));
  await page.click('#trainBtn');
  await expect(page.locator('#metricsTable tbody tr').first()).toBeVisible();
}

test.describe('A1. Default loading uses only bundled code', () => {
  test('the default address makes no request to any other site, workers included', async ({ page }) => {
    const requests = [];
    page.on('request', r => requests.push(r.url()));
    await openApp(page, '/');
    await trainPipe(page);
    const origin = new URL(page.url()).origin;
    const foreign = requests.filter(u => !u.startsWith(origin) && !u.startsWith('data:') && !u.startsWith('blob:'));
    expect(foreign).toEqual([]);
    const status = await page.evaluate(() => window.__dependencyStatus);
    expect(status.modeRequested).toBe('local-only');
    for (const lib of Object.values(status.libraries)) expect(lib.source).toBe('local');
    await expect(page.locator('#runtimeMode')).toContainText('Offline mode');
  });

  test('the content security policy allows no remote script or connection', async ({ page }) => {
    await openApp(page, '/');
    const csp = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content');
    expect(csp).not.toMatch(/https?:/);
    expect(csp).toMatch(/script-src 'self';/);
    expect(csp).toMatch(/form-action 'self'/);
  });

  test('bundled libraries and the training worker carry the release version', async ({ page }) => {
    const requests = [];
    page.on('request', r => requests.push(r.url()));
    await openApp(page, '/');
    const version = await page.evaluate(() => window.LRS_BUILD_CONFIG.applicationVersion);
    for (const name of ['vendor/csv-parser-lite.js', 'vendor/plotly-3.3.1.min.js']) {
      expect(requests.some(u => u.includes(name) && u.includes(`?v=${version}`)), name).toBe(true);
    }
    // The worker is created at start-up; its URL and its own imports carry ?v= too.
    await expect.poll(() => requests.some(u => u.includes(`lrs-worker.js?v=${version}`))).toBe(true);
    await expect.poll(() => requests.some(u => u.includes(`platform-core.js?v=${version}`))).toBe(true);
  });
});

test.describe('A2. Local recovery is opt-in', () => {
  test('training with recovery off stores nothing in the browser', async ({ page }) => {
    await openApp(page);
    await trainPipe(page);
    const stored = await page.evaluate(async () => ({
      local: Object.keys(localStorage), session: Object.keys(sessionStorage),
      indexedDb: indexedDB.databases ? (await indexedDB.databases()).map(d => d.name) : [],
      cookies: document.cookie }));
    expect(stored).toEqual({ local: [], session: [], indexedDb: [], cookies: '' });
  });

  test('switching recovery on saves the project; switching it off deletes it', async ({ page }) => {
    await openApp(page);
    await trainPipe(page);
    await page.click('#systemRecoveryBtn');
    await page.check('#recoveryEnabled');
    await expect(page.locator('#recoverySummary')).toContainText('Recovery snapshot available');
    await expect(page.locator('#recoverySummary')).toContainText('1 fitted model');
    expect(await page.evaluate(k => localStorage.getItem(k) !== null, RECOVERY_KEY)).toBe(true);
    await page.uncheck('#recoveryEnabled');
    await expect(page.locator('#recoverySummary')).toContainText('Local recovery is off');
    expect(await page.evaluate(() => Object.keys(localStorage))).toEqual([]);
  });

  test('a copy saved automatically by an earlier version is announced, not kept silently', async ({ page }) => {
    await page.addInitScript(key => {
      if (sessionStorage.getItem('seeded')) return;
      sessionStorage.setItem('seeded', '1');
      localStorage.setItem(key, JSON.stringify({ artifactType: 'local-regression-recovery', schemaVersion: 1,
        applicationVersion: '2026.11.0', savedAt: '2026-11-28T12:00:00Z', originalCsvIncluded: false,
        snapshot: { project: { artifacts: [{}, {}] } } }));
    }, RECOVERY_KEY);
    await openApp(page);
    const notice = page.locator('#earlierRecoveryNotice');
    await expect(notice).toContainText('saved automatically by an earlier version');
    await notice.getByRole('button', { name: 'Restore or delete it' }).click();
    await expect(page.locator('#recoverySummary')).toContainText('2 fitted model');
    await page.click('#discardRecoveryBtn');
    expect(await page.evaluate(k => localStorage.getItem(k), RECOVERY_KEY)).toBeNull();
    await expect(notice).toHaveCount(0);
  });
});

// --- Approved prediction packages ------------------------------------------------------

async function makePackage(page) {
  await trainPipe(page);
  return page.evaluate(async () => {
    const review = new Date(Date.now() + 90 * 864e5).toISOString().slice(0, 10);
    const approval = { status: 'approved-with-conditions', modelName: 'Pipe test model', owner: 'Owner',
      reviewer: 'Reviewer', intendedUse: 'Testing', reviewDate: review, conditions: 'Test only' };
    return window.LRSApproval.createApprovedPackage(window.LocalRegressionApp.state.artifact, approval);
  });
}

const verify = (page, pkg) => page.evaluate(async p => {
  try { const r = await window.LRSApproval.verifyApprovedPackage(p);
    return { ok: true, authenticityVerified: r.authenticityVerified, checksumMatched: r.checksumMatched };
  } catch (e) { return { ok: false, error: e.message }; }
}, pkg);

// Recompute the stored checksum exactly as the app does (approval-core packageDigest).
const reseal = (page, pkg) => page.evaluate(async p => {
  const copy = JSON.parse(JSON.stringify(p)); delete copy.integrity; delete copy.organizationalSignature;
  p.integrity = { ...p.integrity, value: await window.LRSPlatform.sha256Hex(window.LRSApproval.stableStringify(copy)) };
  return p;
}, pkg);

const firstCoefficientEdited = pkg => {
  const copy = JSON.parse(JSON.stringify(pkg));
  const model = copy.modelArtifact.model;
  const key = Object.keys(model).find(k => Array.isArray(model[k]) && typeof model[k][0] === 'number');
  model[key][0] += 1;
  return copy;
};

test.describe('A3. Approved packages: what the checksum and the signature do and do not prove', () => {
  test('without trusted keys: damage is detected, but the checksum is not tamper protection', async ({ page }) => {
    await openApp(page);
    const pkg = await makePackage(page);
    expect(await verify(page, pkg)).toEqual({ ok: true, authenticityVerified: false, checksumMatched: true });

    const damaged = firstCoefficientEdited(pkg);
    const r1 = await verify(page, damaged);
    expect(r1.ok).toBe(false);

    // Edited AND checksum recomputed: here the reviewer's name is changed. It is accepted, which
    // is why the app calls the checksum corruption detection, not tamper protection.
    const resealed = await reseal(page, { ...pkg, approval: { ...pkg.approval, reviewer: 'Someone else' } });
    expect(await verify(page, resealed)).toEqual({ ok: true, authenticityVerified: false, checksumMatched: true });
  });

  test('loaded through the interface, a package is labelled with what was and was not checked', async ({ page }) => {
    await openApp(page);
    const pkg = await makePackage(page);
    await page.setInputFiles('#approvedPackageFile', { name: 'model.mlpredict.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(pkg)) });
    const summary = page.locator('#approvedPackageSummary');
    await expect(summary).toContainText('Checksum: matches (detects accidental damage, not deliberate edits)');
    await expect(summary).toContainText('not signed, so who issued this package is not verified');
    await expect(summary).not.toContainText('SHA-256 verified');
    // Before 2026-11-29 this load failed for every package ("lifecycleStatus is not defined").
    await expect(page.locator('#alertRegion')).toContainText('Approved package loaded and verified');
    await expect(summary).toContainText('approved-with-conditions');

    // Operate it: predict new rows. The output says what was checked, without claiming integrity.
    await page.setInputFiles('#predictionFile', PIPE_CSV);
    await expect.poll(() => page.evaluate(() => window.LocalRegressionApp.state.predictionOutput.length)).toBeGreaterThan(0);
    const first = await page.evaluate(() => window.LocalRegressionApp.state.predictionOutput[0]);
    expect(first.checksum_matched).toBe(true);
    expect(first.signature_verified).toBe(false);
    expect(first).not.toHaveProperty('integrity_verified');
    expect(Number.isFinite(first.prediction)).toBe(true);
  });

  test('with a trusted key configured: unsigned and signature-stripped packages are rejected', async ({ page }) => {
    const { subtle } = webcrypto;
    const keys = await subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
    const publicJwk = await subtle.exportKey('jwk', keys.publicKey);
    await page.route('**/js/build-config.js*', async route => {
      const body = (await (await route.fetch()).text())
        .replace('trustedSigningKeys:Object.freeze({})', `trustedSigningKeys:Object.freeze({"test-key":${JSON.stringify(publicJwk)}})`);
      await route.fulfill({ body, contentType: 'application/javascript' });
    });
    await openApp(page);
    expect(await page.evaluate(() => window.LRSApproval.signaturesRequired())).toBe(true);
    const pkg = await makePackage(page);

    const unsigned = await verify(page, pkg);
    expect(unsigned.ok).toBe(false);
    expect(unsigned.error).toContain('only accepts packages signed');

    const sig = await subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, keys.privateKey, new TextEncoder().encode(pkg.integrity.value));
    const signed = JSON.parse(JSON.stringify(pkg));
    signed.organizationalSignature = { status: 'signed', algorithm: 'ECDSA-P256-SHA256', keyId: 'test-key',
      signer: 'Test organisation', signedAt: new Date().toISOString(), publicKeyJwk: null, value: Buffer.from(sig).toString('base64') };
    expect(await verify(page, signed)).toEqual({ ok: true, authenticityVerified: true, checksumMatched: true });

    // The audit's scenario: strip the signature from a signed package.
    const stripped = JSON.parse(JSON.stringify(signed));
    stripped.organizationalSignature = { status: 'unsigned', algorithm: null, keyId: null, signer: null, signedAt: null, publicKeyJwk: null, value: null };
    expect((await verify(page, stripped)).ok).toBe(false);

    // Signed, then edited with the checksum recomputed: the signature no longer matches.
    const edited = await reseal(page, { ...signed, approval: { ...signed.approval, reviewer: 'Someone else' } });
    expect((await verify(page, edited)).ok).toBe(false);
  });
});

test.describe('A4. Malicious file content is shown as text, never run', () => {
  test('HTML in column names and category values is escaped everywhere it is displayed', async ({ page }) => {
    const payload = '<img src=x id=pwn onerror="window.__xss=1">';
    const rows = ['size_m,"' + payload.replace(/"/g, '""') + '",result'];
    for (let i = 0; i < 40; i++) rows.push(`${(i * 0.37).toFixed(3)},"${i % 2 ? payload.replace(/"/g, '""') : 'plain'}",${(i * 1.9 + 3).toFixed(3)}`);
    await openApp(page);
    await page.locator('.top-nav [data-nav="project"]').click();
    await page.setInputFiles('#csvFile', { name: '<b>evil</b>.csv', mimeType: 'text/csv', buffer: Buffer.from(rows.join('\n')) });
    await expect(page.locator('#targetColumn option', { hasText: 'result' })).toHaveCount(1);
    await page.evaluate(() => window.EMSProjectShell.goToPanel('step-features'));
    await page.selectOption('#targetColumn', 'result');
    await page.locator('#featureList input[type="checkbox"]').evaluateAll(boxes => boxes.forEach(b => { if (!b.checked) b.click(); }));
    await page.evaluate(() => window.EMSProjectShell.goToPanel('step-split'));
    await page.click('#trainBtn');
    await expect(page.locator('#metricsTable tbody tr').first()).toBeVisible();
    await page.evaluate(() => window.EMSProjectShell.goToPanel('step-diagnostics'));
    expect(await page.locator('#pwn, b:text-is("evil")').count()).toBe(0);
    expect(await page.evaluate(() => window.__xss)).toBeUndefined();
    await expect(page.locator('body')).toContainText('<img src=x');
  });
});
