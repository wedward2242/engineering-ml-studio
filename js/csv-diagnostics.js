
// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 United Kingdom Research and Innovation (UKRI)

(function (global) {
  'use strict';

  function scanRecords(text, delimiter) {
    const records = [];
    let fields = 1;
    let inQuotes = false;
    let recordHasContent = false;
    let quoteError = false;

    for (let i = 0; i < text.length; i++) {
      const char = text[i];
      const next = text[i + 1];

      if (char === '"') {
        if (inQuotes && next === '"') {
          i++;
        } else {
          inQuotes = !inQuotes;
        }
        recordHasContent = true;
      } else if (!inQuotes && char === delimiter) {
        fields++;
        recordHasContent = true;
      } else if (!inQuotes && (char === '\n' || char === '\r')) {
        if (recordHasContent || fields > 1) records.push(fields);
        fields = 1;
        recordHasContent = false;

        if (char === '\r' && next === '\n') i++;
      } else if (!/\s/.test(char) || inQuotes) {
        recordHasContent = true;
      }
    }

    if (inQuotes) quoteError = true;
    if (recordHasContent || fields > 1) records.push(fields);

    return { records, quoteError };
  }

  function analyse(csvText, options = {}) {
    const findings = [];

    if (typeof csvText !== 'string' || !csvText.trim()) {
      return findings;
    }

    const delimiter = options.delimiter || ',';
    const scan = scanRecords(csvText, delimiter);
    const expectedFields = scan.records[0] || 0;

    if (scan.quoteError) {
      findings.push({
        severity: 'error',
        category: 'malformed-quoting',
        message: 'The CSV contains an unclosed quoted field. Check the quotation marks before importing.'
      });
    }

    if (scan.quoteError) {
      findings.push({
        severity: 'error',
        category: 'malformed-quoting',
        message: 'The CSV contains an unclosed quoted field. Check the quotation marks before importing.'
      });
      return findings;
    }

    const inconsistentRows = scan.records
      .slice(1)
      .map((count, index) => ({ row: index + 2, count }))
      .filter(record => record.count !== expectedFields);

    if (inconsistentRows.length) {
      findings.push({
        severity: 'warning',
        category: 'inconsistent-row-width',
        message: `${inconsistentRows.length} data row(s) have a different number of fields from the header. Check for missing or extra values.`
      });
    }

    return findings;
  }

  global.LRSCsvDiagnostics = Object.freeze({
    analyse
  });
})(typeof window !== 'undefined' ? window : globalThis);
