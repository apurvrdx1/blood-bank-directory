// CSV stock import for the Blood Bank Directory.
// Columns: bank_id,bank_name,city,blood_type,units (one row per bank and blood type).

import { BLOOD_TYPES, addBank } from './directory.js';

const HEADER = ['bank_id', 'bank_name', 'city', 'blood_type', 'units'];

/** Split CSV text into records of { line, fields }. `line` is the 1-based start line. */
function parseRecords(text) {
  const records = [];
  let fields = [];
  let field = '';
  let inQuotes = false;
  let line = 1;
  let startLine = 1;

  const endRecord = () => {
    fields.push(field);
    records.push({ line: startLine, fields });
    fields = [];
    field = '';
  };

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        if (ch === '\n') line++;
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      fields.push(field);
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      endRecord();
      line++;
      startLine = line;
    } else {
      field += ch;
    }
  }
  if (field !== '' || fields.length > 0) endRecord();
  return records;
}

/**
 * Import CSV stock rows into `dir` using addBank.
 * Returns { imported, errors }; bad rows are skipped and reported, never thrown.
 */
export function importCsv(dir, csvText) {
  const errors = [];
  let imported = 0;
  const records = parseRecords(typeof csvText === 'string' ? csvText : '');
  let seenRow = false;

  for (const { line, fields } of records) {
    if (fields.length === 1 && fields[0].trim() === '') continue; // blank line

    if (!seenRow) {
      seenRow = true;
      const isHeader =
        fields.length === HEADER.length &&
        fields.every((f, i) => f.trim().toLowerCase() === HEADER[i]);
      if (isHeader) continue;
    }

    if (fields.length !== HEADER.length) {
      errors.push({ line, message: `expected ${HEADER.length} columns but found ${fields.length}` });
      continue;
    }

    const [id, name, city, type, units] = fields.map((f) => f.trim());
    if (id === '') {
      errors.push({ line, message: 'missing bank_id' });
      continue;
    }
    if (!BLOOD_TYPES.includes(type)) {
      errors.push({ line, message: `unknown blood type "${type}"` });
      continue;
    }
    if (!/^\d+$/.test(units) || !Number.isSafeInteger(Number(units))) {
      errors.push({ line, message: `invalid units "${units}"` });
      continue;
    }

    addBank(dir, { id, name, city, stock: { [type]: Number(units) } });
    imported++;
  }

  return { imported, errors };
}
