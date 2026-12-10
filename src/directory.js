// Core data model for the Blood Bank Directory.
// A directory is a Map of bank id -> { id, name, city, stock }, where stock maps
// a blood type to a whole number of units.

export const BLOOD_TYPES = ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'];

export function createDirectory() {
  return new Map();
}

/**
 * Add a bank. Adding an id that already exists merges stock (units are added).
 * Returns the stored bank record.
 */
export function addBank(dir, { id, name, city, stock = {} }) {
  for (const [type, units] of Object.entries(stock)) {
    if (!BLOOD_TYPES.includes(type)) throw new TypeError(`Unknown blood type: ${type}`);
    if (!Number.isInteger(units) || units < 0) {
      throw new RangeError(`Stock for ${type} must be a non-negative integer`);
    }
  }
  const existing = dir.get(id);
  const merged = { ...(existing ? existing.stock : {}) };
  for (const [type, units] of Object.entries(stock)) {
    merged[type] = (merged[type] ?? 0) + units;
  }
  const bank = existing
    ? { ...existing, stock: merged }
    : { id, name, city, stock: merged };
  dir.set(id, bank);
  return bank;
}

/**
 * Change the units of one blood type at one bank by `delta`.
 * Never goes below zero. Returns the new count; unknown bank returns 0.
 */
export function updateStock(dir, id, type, delta) {
  if (!BLOOD_TYPES.includes(type)) throw new TypeError(`Unknown blood type: ${type}`);
  if (!Number.isInteger(delta)) throw new RangeError('delta must be an integer');
  const bank = dir.get(id);
  if (!bank) return 0;
  const units = Math.max(0, (bank.stock[type] ?? 0) + delta);
  dir.set(id, { ...bank, stock: { ...bank.stock, [type]: units } });
  return units;
}

/** Banks holding at least `minUnits` of `type`, most units first. */
export function banksWithType(dir, type, minUnits = 1) {
  return [...dir.values()]
    .filter((bank) => (bank.stock[type] ?? 0) >= minUnits)
    .sort((a, b) => b.stock[type] - a.stock[type]);
}

/** Every (bank, type) at or below `threshold` units, lowest first. */
export function lowStock(dir, threshold = 5) {
  const rows = [];
  for (const bank of dir.values()) {
    for (const [type, units] of Object.entries(bank.stock)) {
      if (units <= threshold) rows.push({ id: bank.id, name: bank.name, type, units });
    }
  }
  return rows.sort((a, b) => a.units - b.units);
}

/** Total units across all banks, or for one blood type when `type` is given. */
export function totalUnits(dir, type) {
  let total = 0;
  for (const bank of dir.values()) {
    for (const [t, units] of Object.entries(bank.stock)) {
      if (type === undefined || t === type) total += units;
    }
  }
  return total;
}
