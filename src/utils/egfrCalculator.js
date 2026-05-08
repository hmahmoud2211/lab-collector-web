/**
 * CKD-EPI 2021 Creatinine Equation (Race-Free)
 *
 * Reference: Inker LA, et al. N Engl J Med. 2021;385(19):1737-1749.
 *
 * eGFR = 142 × min(Scr/κ, 1)^α × max(Scr/κ, 1)^(−1.200)
 *         × 0.9938^Age × (1.012 if female)
 *
 * Where:
 *   Scr = serum creatinine in mg/dL
 *   κ   = 0.7 (female) or 0.9 (male)
 *   α   = −0.241 (female) or −0.302 (male)
 */

import { convertToMgDl } from './creatinineConverter';

/**
 * Calculate eGFR using the CKD-EPI 2021 race-free creatinine equation.
 *
 * @param {Object} params
 * @param {number} params.creatinine       – serum creatinine value
 * @param {string} params.creatinineUnit   – unit of the creatinine value
 * @param {number} params.age              – patient age in years
 * @param {'male'|'female'} params.sex     – patient biological sex
 * @returns {number} estimated GFR in mL/min/1.73 m²
 */
export function calculateEGFR({ creatinine, creatinineUnit, age, sex }) {
  // Validate inputs
  if (creatinine == null || isNaN(creatinine) || creatinine <= 0) {
    throw new Error('Invalid creatinine value. Must be a positive number.');
  }
  if (!age || isNaN(age) || age <= 0 || age > 150) {
    throw new Error('Invalid age. Must be between 1 and 150.');
  }
  if (!['male', 'female'].includes(sex?.toLowerCase())) {
    throw new Error('Invalid sex. Must be "male" or "female".');
  }

  // Convert to mg/dL if necessary
  const { value: scrMgDl } = convertToMgDl(creatinine, creatinineUnit);

  const isFemale = sex.toLowerCase() === 'female';
  const kappa = isFemale ? 0.7 : 0.9;
  const alpha = isFemale ? -0.241 : -0.302;

  const scrOverKappa = scrMgDl / kappa;

  const minTerm = Math.pow(Math.min(scrOverKappa, 1), alpha);
  const maxTerm = Math.pow(Math.max(scrOverKappa, 1), -1.200);
  const ageTerm = Math.pow(0.9938, age);
  const sexFactor = isFemale ? 1.012 : 1;

  const egfr = 142 * minTerm * maxTerm * ageTerm * sexFactor;

  return Math.round(egfr * 10) / 10; // Round to 1 decimal
}
