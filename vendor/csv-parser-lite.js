(function (global) {
  'use strict';

  function parseCSV(text, options) {
    options = options || {};
    const delimiter = options.delimiter || detectDelimiter(text);
    const rows = [];
    const errors = [];
    let row = [];
    let field = '';
    let inQuotes = false;

    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      const next = text[i + 1];
      if (inQuotes) {
        if (ch === '"' && next === '"') {
          field += '"'; i++;
        } else if (ch === '"') {
          inQuotes = false;
        } else {
          field += ch;
        }
      } else if (ch === '"') {
        inQuotes = true;
      } else if (ch === delimiter) {
        row.push(field); field = '';
      } else if (ch === '\n') {
        row.push(field.replace(/\r$/, '')); field = '';
        if (!options.skipEmptyLines || row.some(v => String(v).trim() !== '')) rows.push(row);
        row = [];
      } else {
        field += ch;
      }
    }
    if (inQuotes) {
      errors.push({
        type: 'unclosed-quote',
        message: 'CSV contains an unclosed quoted field.'
      });
    }
    if (field.length || row.length) {
      row.push(field.replace(/\r$/, ''));
      if (!options.skipEmptyLines || row.some(v => String(v).trim() !== '')) rows.push(row);
    }

if (!rows.length) return { data: [], errors, meta: { delimiter } };
if (options.header) {
  const headers = rows.shift().map((h, i) => String(h || `column_${i + 1}`).trim());

  rows.forEach((values, i) => {
    if (values.length !== headers.length) {
      errors.push({
        type: 'field-count',
        row: i + 2,
        expected: headers.length,
        actual: values.length,
        message: `Row ${i + 2} contains ${values.length} fields; expected ${headers.length}.`
      });
    }
  });

  const data = rows.map(values => {
    const obj = {};
    headers.forEach((h, i) => { obj[h] = values[i] == null ? '' : values[i]; });
    return obj;
  });
  return { data, errors, meta: { delimiter, fields: headers } };
}
return { data: rows, errors, meta: { delimiter } };
  }

  function detectDelimiter(text) {
    // Test the supported delimiters against the first eight non-empty records.
    const candidates = [',', '\t', ';', '|'];

    function getRecordWidths(sample, delimiter) {
      const widths = [];
      let fieldCount = 1;
      let inQuotes = false;
      let recordHasContent = false;

      // Count fields while respecting quoted values and escaped quotes.
      for (let i = 0; i < sample.length && widths.length < 8; i++) {
        const ch = sample[i];
        const next = sample[i + 1];

        if (inQuotes) {
          if (ch === '"' && next === '"') {
            i++;
          } else if (ch === '"') {
            inQuotes = false;
          }
        } else if (ch === '"') {
          inQuotes = true;
          recordHasContent = true;
        } else if (ch === delimiter) {
          fieldCount++;
          recordHasContent = true;
        } else if (ch === '\n') {
          if (recordHasContent) widths.push(fieldCount);
          fieldCount = 1;
          recordHasContent = false;
        } else if (ch !== '\r' && ch.trim() !== '') {
          recordHasContent = true;
        }
      }

      // Include the final record when the sample does not end with a newline.
      if (recordHasContent && widths.length < 8) {
        widths.push(fieldCount);
      }

      return widths;
    }

    // Select the delimiter with the strongest repeated record structure.
    let best = ',';
    let bestWidth = 1;
    let bestCount = 0;
    const sample = String(text || '');

    for (const delimiter of candidates) {
      const widths = getRecordWidths(sample, delimiter);
      const frequency = new Map();

      // Count how often each field width occurs for this delimiter.
      for (const width of widths) {
        frequency.set(width, (frequency.get(width) || 0) + 1);
      }

      // Find the most common field width.
      for (const [width, count] of frequency) {
        if (
          width > 1 &&
          (count > bestCount || (count === bestCount && width > bestWidth))
        ) {
          best = delimiter;
          bestWidth = width;
          bestCount = count;
        }
      }
    }

    return best;
  }

  function escapeField(value, delimiter) {
    const s = value == null ? '' : String(value);
    if (s.includes('"') || s.includes('\n') || s.includes('\r') || s.includes(delimiter)) {
      return '"' + s.replace(/"/g, '""') + '"';
    }
    return s;
  }

  function unparse(data, options) {
    options = options || {};
    const delimiter = options.delimiter || ',';
    if (!Array.isArray(data) || data.length === 0) return '';
    if (Array.isArray(data[0])) return data.map(r => r.map(v => escapeField(v, delimiter)).join(delimiter)).join('\r\n');
    const fields = options.columns || Object.keys(data[0]);
    const lines = [fields.map(v => escapeField(v, delimiter)).join(delimiter)];
    for (const row of data) lines.push(fields.map(f => escapeField(row[f], delimiter)).join(delimiter));
    return lines.join('\r\n');
  }

  global.CSVLite = { parse: parseCSV, unparse };
})(window);
