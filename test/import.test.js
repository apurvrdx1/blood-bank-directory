import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createDirectory } from '../src/directory.js';
import { importCsv } from '../src/import.js';

// All sample data is fictional.
const HEADER = 'bank_id,bank_name,city,blood_type,units';

test('importCsv imports rows and merges rows of the same bank', () => {
  const dir = createDirectory();
  const csv = [
    'maple,Maple Row Donor Centre,Fernvale,O-,12',
    'maple,Maple Row Donor Centre,Fernvale,A+,3',
    'harbor,Harborlight Blood Depot,Saltmere,B+,20',
    'maple,Maple Row Donor Centre,Fernvale,O-,5',
  ].join('\n');
  const result = importCsv(dir, csv);
  assert.deepEqual(result, { imported: 4, errors: [] });
  assert.equal(dir.size, 2);
  assert.deepEqual(dir.get('maple'), {
    id: 'maple',
    name: 'Maple Row Donor Centre',
    city: 'Fernvale',
    stock: { 'O-': 17, 'A+': 3 },
  });
  assert.deepEqual(dir.get('harbor').stock, { 'B+': 20 });
});

test('importCsv skips an optional header row', () => {
  const dir = createDirectory();
  const result = importCsv(dir, `${HEADER}\nmaple,Maple,Fernvale,O-,1\n`);
  assert.deepEqual(result, { imported: 1, errors: [] });
  assert.equal(dir.size, 1);
  assert.equal(importCsv(createDirectory(), HEADER).imported, 0);
});

test('importCsv ignores blank lines and handles LF and CRLF', () => {
  const lf = createDirectory();
  const crlf = createDirectory();
  const rows = ['', HEADER, '', 'maple,Maple,Fernvale,O-,2', '', 'maple,Maple,Fernvale,O+,3', ''];
  assert.deepEqual(importCsv(lf, rows.join('\n')), { imported: 2, errors: [] });
  assert.deepEqual(importCsv(crlf, rows.join('\r\n')), { imported: 2, errors: [] });
  assert.deepEqual(lf.get('maple'), crlf.get('maple'));
  assert.deepEqual(lf.get('maple').stock, { 'O-': 2, 'O+': 3 });
});

test('importCsv supports quoted fields with commas and escaped quotes', () => {
  const dir = createDirectory();
  const csv = 'quill,"Quill Hill, ""Community"" Bank","Fern, Vale",AB+,7';
  assert.deepEqual(importCsv(dir, csv), { imported: 1, errors: [] });
  assert.equal(dir.get('quill').name, 'Quill Hill, "Community" Bank');
  assert.equal(dir.get('quill').city, 'Fern, Vale');
});

test('importCsv reports wrong column counts with 1-based line numbers', () => {
  const dir = createDirectory();
  const csv = [HEADER, 'a,A,Town,O-,1', 'b,B,Town,O-', 'c,C,Town,O-,1,extra', 'd,D,Town,O-,4'].join('\n');
  const { imported, errors } = importCsv(dir, csv);
  assert.equal(imported, 2);
  assert.deepEqual(errors.map((e) => e.line), [3, 4]);
  assert.ok(errors.every((e) => typeof e.message === 'string' && e.message.length > 0));
  assert.deepEqual([...dir.keys()], ['a', 'd']);
});

test('importCsv reports unknown blood types and bad units, skipping those rows', () => {
  const dir = createDirectory();
  const csv = [
    'a,A,Town,C+,1',
    'a,A,Town,O-,-1',
    'a,A,Town,O-,1.5',
    'a,A,Town,O-,abc',
    'a,A,Town,O-,',
    '',
    'a,A,Town,O-,2',
  ].join('\r\n');
  const { imported, errors } = importCsv(dir, csv);
  assert.equal(imported, 1);
  assert.deepEqual(errors.map((e) => e.line), [1, 2, 3, 4, 5]);
  assert.deepEqual(dir.get('a').stock, { 'O-': 2 });
});

test('importCsv accepts zero units', () => {
  const dir = createDirectory();
  assert.deepEqual(importCsv(dir, 'a,A,Town,O-,0'), { imported: 1, errors: [] });
  assert.deepEqual(dir.get('a').stock, { 'O-': 0 });
});

test('importCsv adds to banks already in the directory', () => {
  const dir = createDirectory();
  importCsv(dir, 'a,A,Town,O-,2');
  importCsv(dir, 'a,A,Town,O-,3');
  assert.deepEqual(dir.get('a').stock, { 'O-': 5 });
});

test('importCsv never throws on bad input', () => {
  for (const input of ['', '\n\n', ',,,,', '"unterminated,a,b,c', undefined, null, 42]) {
    const dir = createDirectory();
    const result = importCsv(dir, input);
    assert.equal(typeof result.imported, 'number');
    assert.ok(Array.isArray(result.errors));
  }
  assert.deepEqual(importCsv(createDirectory(), ''), { imported: 0, errors: [] });
});
