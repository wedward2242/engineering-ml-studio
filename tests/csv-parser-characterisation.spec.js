// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 UK Research and Innovation (UKRI)

const { test, expect } = require('@playwright/test');

test('characterises current local CSV parser behaviour', async ({ page }) => {
  // Load the bundled parser without relying on the external CDN.
  await page.goto('/?localOnly=1');
  await page.waitForFunction(() => !!window.CSVEngine);

  // Parse representative awkward CSV inputs without modifying application state.
  const results = await page.evaluate(() => {
    const samples = {
      europeanDecimals: 'feature;target\r\n20,5;1.234,5\r\n21,0;1.300,0',
      unitsInHeaders: 'temperature (°C),pressure (kPa)\r\n20,1.2',
      blankRows: 'a,b\r\n\r\n1,2\r\n , \r\n3,4',
      mixedTypes: 'reading\r\n12\r\nunknown\r\n14',
      duplicateHeaders: 'x,x\r\n1,2',
      thousandsSeparators: 'value\r\n"1,234.56"\r\n"2,345.67"',
      dates: 'date,value\r\n2026-11-24,3.2',
      unevenRows: 'a,b\r\n1,2\r\n3',
      unclosedQuote: 'a,b\r\n"1,2'
    };

    return Object.fromEntries(
      Object.entries(samples).map(([name, csv]) => {
        const parsed = window.CSVEngine.parse(csv, {
          header: true,
          skipEmptyLines: true
        });

        return [name, {
          data: parsed.data,
          errors: parsed.errors,
          fields: parsed.meta && parsed.meta.fields,
          delimiter: parsed.meta && parsed.meta.delimiter
        }];
      })
    );
  });

  // European decimal values remain intact when semicolons separate columns.
  expect(results.europeanDecimals.data[0]).toEqual({
    feature: '20,5',
    target: '1.234,5'
  });

  // Unit-bearing headers are preserved without automatic interpretation.
  expect(results.unitsInHeaders.fields).toEqual([
    'temperature (°C)',
    'pressure (kPa)'
  ]);

  // Blank rows are skipped, while mixed values remain strings.
  expect(results.blankRows.data).toHaveLength(2);
  expect(results.mixedTypes.data.map(row => row.reading))
    .toEqual(['12', 'unknown', '14']);

  // Duplicate headers remain visible in metadata for the shape validator.
  expect(results.duplicateHeaders.fields).toEqual(['x', 'x']);

  // Quoted thousands separators and dates are preserved as text.
  expect(results.thousandsSeparators.data.map(row => row.value))
    .toEqual(['1,234.56', '2,345.67']);
  expect(results.dates.data[0].date).toBe('2026-11-24');

  // Short rows are currently padded with an empty value.
  expect(results.unevenRows.data[0]).toEqual({ a: '1', b: '2' });
  expect(results.unevenRows.data[1]).toEqual({ a: '3', b: '' });

  // Unclosed quotes are reported while retaining the recoverable parsed data.
  expect(results.unclosedQuote.errors.map(error => error.type))
    .toContain('unclosed-quote');
  expect(results.unclosedQuote.data[0]).toEqual({ a: '1,2', b: '' });
});


test('detects CSV delimiters consistently across rows', async ({ page }) => {
  // Load the real bundled parser in local-only mode.
  await page.goto('/?localOnly=1');
  await page.waitForFunction(() => !!window.CSVEngine);

  // Check representative delimiter formats and quote-handling edge cases.
  const results = await page.evaluate(() => {
    const samples = {
      comma: 'feature,target\n20.5,1234.5\n21.0,1300.0',
      semicolonEuropean: 'feature;target\n20,5;1.234,5\n21,0;1.300,0',
      tab: 'feature\ttarget\n20.5\t1234.5\n21.0\t1300.0',
      quotedComma: 'name,value\n"Pressure, inlet",12.5\n"Pressure, outlet",13.5',
      escapedQuote: 'name;value\n"Pipe ""A"", inlet";12,5\n"Pipe ""B"", outlet";13,5',
      blankLines: 'feature;target\n\n20,5;100,0\n \n21,0;110,0\n',
      trailingNewline: 'feature;target\n20,5;100,0\n21,0;110,0\n',
      unevenRows: 'feature;target\n20,5;100,0\n21,0'
    };

    return Object.fromEntries(
      Object.entries(samples).map(([name, csv]) => {
        const parsed = window.CSVEngine.parse(csv, {
          header: true,
          skipEmptyLines: true
        });

        return [name, {
          delimiter: parsed.meta.delimiter,
          fields: parsed.meta.fields,
          rows: parsed.data
        }];
      })
    );
  });

  // Verify that each supported delimiter is detected correctly.
  expect(results.comma.delimiter).toBe(',');
  expect(results.semicolonEuropean.delimiter).toBe(';');
  expect(results.tab.delimiter).toBe('\t');
  expect(results.quotedComma.delimiter).toBe(',');
  expect(results.escapedQuote.delimiter).toBe(';');
  expect(results.blankLines.delimiter).toBe(';');
  expect(results.trailingNewline.delimiter).toBe(';');

  // Verify that quoted content and European decimal values are preserved.
  expect(results.semicolonEuropean.rows[0]).toEqual({
    feature: '20,5',
    target: '1.234,5'
  });
  expect(results.quotedComma.rows[0].name).toBe('Pressure, inlet');
  expect(results.escapedQuote.rows[0].name).toBe('Pipe "A", inlet');

  // An uneven row should not change delimiter detection for the file.
  expect(results.unevenRows.delimiter).toBe(';');
});


test('reports malformed CSV rows and unclosed quotes', async ({ page }) => {
  await page.goto('/?localOnly=1');
  await page.waitForFunction(() => !!window.CSVEngine);

  const results = await page.evaluate(() => {
    const samples = {
      shortRow: 'a,b\n1,2\n3',
      excessRow: 'a,b\n1,2,3',
      unclosedQuote: 'a,b\n"1,2'
    };

    return Object.fromEntries(
      Object.entries(samples).map(([name, csv]) => {
        const parsed = window.CSVEngine.parse(csv, {
          header: true,
          skipEmptyLines: true
        });

        return [name, {
          data: parsed.data,
          errors: parsed.errors
        }];
      })
    );
  });

  expect(results.shortRow.errors.length).toBeGreaterThan(0);
  expect(results.excessRow.errors.length).toBeGreaterThan(0);
  expect(results.unclosedQuote.errors.length).toBeGreaterThan(0);
});


