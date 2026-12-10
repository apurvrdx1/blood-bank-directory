import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  BLOOD_TYPES,
  createDirectory,
  addBank,
  updateStock,
  banksWithType,
  lowStock,
  totalUnits,
} from '../src/directory.js';

// All sample data is fictional.
function sampleDirectory() {
  const dir = createDirectory();
  addBank(dir, { id: 'maple', name: 'Maple Row Donor Centre', city: 'Fernvale', stock: { 'O-': 12, 'A+': 3 } });
  addBank(dir, { id: 'harbor', name: 'Harborlight Blood Depot', city: 'Saltmere', stock: { 'O-': 4, 'B+': 20 } });
  addBank(dir, { id: 'quill', name: 'Quill Hill Community Bank', city: 'Fernvale', stock: { 'O-': 30 } });
  return dir;
}

test('BLOOD_TYPES lists the eight ABO/Rh types in order', () => {
  assert.deepEqual(BLOOD_TYPES, ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+']);
});

test('addBank stores a bank and merges stock when the id already exists', () => {
  const dir = sampleDirectory();
  assert.equal(dir.size, 3);
  addBank(dir, { id: 'maple', name: 'Maple Row Donor Centre', city: 'Fernvale', stock: { 'O-': 3, 'AB-': 2 } });
  assert.equal(dir.size, 3);
  assert.deepEqual(dir.get('maple').stock, { 'O-': 15, 'A+': 3, 'AB-': 2 });
});

test('updateStock changes units, never goes below zero, and ignores unknown banks', () => {
  const dir = sampleDirectory();
  assert.equal(updateStock(dir, 'maple', 'A+', 5), 8);
  assert.equal(updateStock(dir, 'maple', 'A+', -100), 0);
  assert.equal(dir.get('maple').stock['A+'], 0);
  assert.equal(updateStock(dir, 'nowhere', 'O-', 5), 0);
  assert.equal(dir.has('nowhere'), false);
});

test('addBank rejects unknown blood types and leaves the directory unchanged', () => {
  const dir = sampleDirectory();
  assert.throws(
    () => addBank(dir, { id: 'maple', name: 'x', city: 'y', stock: { 'O-': 1, 'Z+': 2 } }),
    (err) => err instanceof TypeError && err.message.includes('Z+'),
  );
  assert.deepEqual(dir.get('maple').stock, { 'O-': 12, 'A+': 3 });
  assert.throws(() => addBank(dir, { id: 'new', name: 'x', city: 'y', stock: { 'Z+': 1 } }), TypeError);
  assert.equal(dir.has('new'), false);
});

test('addBank rejects stock that is not a non-negative integer and leaves the directory unchanged', () => {
  const dir = sampleDirectory();
  for (const bad of [-1, 1.5, '3', NaN, undefined]) {
    assert.throws(
      () => addBank(dir, { id: 'maple', name: 'x', city: 'y', stock: { 'O-': 1, 'B+': bad } }),
      (err) => err instanceof RangeError && err.message.includes('B+'),
    );
  }
  assert.deepEqual(dir.get('maple').stock, { 'O-': 12, 'A+': 3 });
  assert.equal(dir.size, 3);
});

test('updateStock rejects unknown blood types and leaves the directory unchanged', () => {
  const dir = sampleDirectory();
  assert.throws(
    () => updateStock(dir, 'maple', 'Z+', 1),
    (err) => err instanceof TypeError && err.message.includes('Z+'),
  );
  assert.deepEqual(dir.get('maple').stock, { 'O-': 12, 'A+': 3 });
});

test('updateStock rejects non-integer delta and leaves the directory unchanged', () => {
  const dir = sampleDirectory();
  for (const bad of [1.5, NaN, '2', undefined, Infinity]) {
    assert.throws(
      () => updateStock(dir, 'maple', 'O-', bad),
      (err) => err instanceof RangeError && err.message.includes('delta'),
    );
  }
  assert.deepEqual(dir.get('maple').stock, { 'O-': 12, 'A+': 3 });
});

test('banksWithType returns banks with enough units, most first', () => {
  const dir = sampleDirectory();
  assert.deepEqual(banksWithType(dir, 'O-').map((b) => b.id), ['quill', 'maple', 'harbor']);
  assert.deepEqual(banksWithType(dir, 'O-', 10).map((b) => b.id), ['quill', 'maple']);
  assert.deepEqual(banksWithType(dir, 'AB+'), []);
});

test('lowStock lists types at or below the threshold, lowest first, and totalUnits sums', () => {
  const dir = sampleDirectory();
  assert.deepEqual(lowStock(dir, 3), [{ id: 'maple', name: 'Maple Row Donor Centre', type: 'A+', units: 3 }]);
  assert.deepEqual(lowStock(dir), [
    { id: 'maple', name: 'Maple Row Donor Centre', type: 'A+', units: 3 },
    { id: 'harbor', name: 'Harborlight Blood Depot', type: 'O-', units: 4 },
  ]);
  assert.equal(totalUnits(dir), 69);
  assert.equal(totalUnits(dir, 'O-'), 46);
  assert.equal(totalUnits(dir, 'AB+'), 0);
});
