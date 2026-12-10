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
  compatibleDonors,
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

test('compatibleDonors returns donor types in BLOOD_TYPES order for all 8 types', () => {
  assert.deepEqual(compatibleDonors('O-'), ['O-']);
  assert.deepEqual(compatibleDonors('O+'), ['O-', 'O+']);
  assert.deepEqual(compatibleDonors('A-'), ['O-', 'A-']);
  assert.deepEqual(compatibleDonors('A+'), ['O-', 'O+', 'A-', 'A+']);
  assert.deepEqual(compatibleDonors('B-'), ['O-', 'B-']);
  assert.deepEqual(compatibleDonors('B+'), ['O-', 'O+', 'B-', 'B+']);
  assert.deepEqual(compatibleDonors('AB-'), ['O-', 'A-', 'B-', 'AB-']);
  assert.deepEqual(compatibleDonors('AB+'), BLOOD_TYPES);
});

test('compatibleDonors throws a TypeError for invalid input', () => {
  assert.throws(() => compatibleDonors('C+'), TypeError);
  assert.throws(() => compatibleDonors('o-'), TypeError);
  assert.throws(() => compatibleDonors(undefined), TypeError);
});
