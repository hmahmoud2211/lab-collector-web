/**
 * Creatinine Unit Converter
 * Converts serum creatinine between µmol/L and mg/dL.
 *
 * Conversion factor: 1 mg/dL = 88.42 µmol/L
 */

const CONVERSION_FACTOR = 88.42;

const SUPPORTED_UNITS = ['mg/dL', 'mg/dl', 'µmol/L', 'µmol/l', 'umol/L', 'umol/l'];

/**
 * Normalise a unit string to a canonical form.
 * @param {string} unit
 * @returns {'mg/dL'|'µmol/L'|null}
 */
export function normalizeUnit(unit) {
  if (!unit) return null;
  const lower = unit.trim().toLowerCase();
  if (lower === 'mg/dl') return 'mg/dL';
  if (['µmol/l', 'umol/l'].includes(lower)) return 'µmol/L';
  return null;
}

/**
 * Convert creatinine to mg/dL if it is not already.
 * @param {number} value  – the creatinine measurement
 * @param {string} unit   – original unit string
 * @returns {{ value: number, unit: string }} – value in mg/dL
 * @throws {Error} if the unit is unsupported
 */
export function convertToMgDl(value, unit) {
  const canonical = normalizeUnit(unit);

  if (!canonical) {
    throw new Error(
      `Unsupported creatinine unit "${unit}". Supported units: ${SUPPORTED_UNITS.join(', ')}`
    );
  }

  if (canonical === 'mg/dL') {
    return { value, unit: 'mg/dL' };
  }

  // µmol/L → mg/dL
  return {
    value: parseFloat((value / CONVERSION_FACTOR).toFixed(4)),
    unit: 'mg/dL',
  };
}

/**
 * Check whether a given unit string is supported.
 * @param {string} unit
 * @returns {boolean}
 */
export function isSupportedUnit(unit) {
  return normalizeUnit(unit) !== null;
}
