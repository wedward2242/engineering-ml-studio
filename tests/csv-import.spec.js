
// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 UK Research and Innovation (UKRI)

const { test, expect } = require('@playwright/test');

async function openProject(page) {
  // Start with the bundled parser so the test is deterministic and offline.
  await page.goto('/?localOnly=1');
  await expect(page.locator('.top-nav')).toBeVisible();

  // Enter Project mode through the application's normal navigation.
  await page.locator('.top-nav [data-nav="project"]').click();
  await expect(page.locator('#view-project')).toBeVisible();
  await page.waitForFunction(() => !!window.EMSProjectShell);
}

async function uploadCsv(page, csv, filename = 'test.csv') {
  // Upload an in-memory CSV file through the real file input.
  await page.locator('#csvFile').setInputFiles({
    name: filename,
    mimeType: 'text/csv',
    buffer: Buffer.from(csv, 'utf8')
  });
}

test.describe('CSV import hardening', () => {
  test('exposes the local CSV parser and rejects duplicate headers', async ({ page }) => {
    await page.goto('/?localOnly=1');
    await page.waitForFunction(() =>
      !!(window.LRSSecurity && window.CSVEngine)
    );

    const result = await page.evaluate(() => {
      const shape = window.LRSSecurity.validateCsvShape(
        [{ temperature: '20', temperature_duplicate: '21' }],
        ['temperature', 'temperature']
      );

      return {
        parserAvailable: typeof window.CSVEngine.parse === 'function',
        validatorAvailable: typeof window.LRSSecurity.validateCsvShape === 'function',
        rowLimit: window.LRSSecurity.limits.csvRows,
        duplicateHeaderIssue: shape.issues.some(
          issue => issue.code === 'duplicate_headers'
        )
      };
    });

    expect(result.parserAvailable).toBe(true);
    expect(result.validatorAvailable).toBe(true);
    expect(result.rowLimit).toBe(200000);
    expect(result.duplicateHeaderIssue).toBe(true);
  });

  test('rejects duplicate headers during an actual Project-mode upload', async ({ page }) => {
    await openProject(page);

    // Duplicate headers currently reach the existing shape validator.
    await uploadCsv(page, 'temperature,temperature\n20,21\n');

    await expect(page.locator('#alertRegion .alert.error'))
      .toContainText('Duplicate CSV headers are not supported');

    // A rejected upload must not unlock feature selection.
    await expect(page.locator('#step-features')).toHaveClass(/locked/);
  });

  test('loads a valid European decimal CSV using the local parser', async ({ page }) => {
    await openProject(page);

    // Semicolons separate columns while commas remain part of numeric values.
    await uploadCsv(
      page,
      'temperature;pressure\n20,5;1.234,5\n21,0;1.300,0\n'
    );

    // Successful parsing should expose both columns for target selection.
    await expect(page.locator('#targetColumn option')).toContainText([
      'temperature',
      'pressure'
    ]);
    await expect(page.locator('#step-features')).not.toHaveClass(/locked/);
    await expect(page.locator('#alertRegion .alert.success'))
      .toContainText('Loaded 2 rows and 2 columns locally.');
    await expect(page.locator('#alertRegion .alert.warning')).toHaveCount(0);
  });

    test('rejects CSV files with unclosed quoted fields', async ({ page }) => {
    await openProject(page);

    await uploadCsv(
      page,
      'temperature,pressure\n20,100\n"21,200\n'
    );

    await expect(page.locator('#alertRegion .alert.error'))
      .toContainText('unclosed quoted field');

    await expect(page.locator('#step-features')).toHaveClass(/locked/);
  });

  test('warns when CSV data rows have inconsistent field counts', async ({ page }) => {
    await openProject(page);

    await uploadCsv(
      page,
      'temperature,pressure\n20,100\n21,200,300\n22,300\n'
    );

    await expect(page.locator('#alertRegion .alert.warning'))
      .toContainText('data row(s) have a different number of fields');

    await expect(page.locator('#step-features')).not.toHaveClass(/locked/);
  });

});
