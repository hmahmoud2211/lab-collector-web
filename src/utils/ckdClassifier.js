/**
 * CKD Stage Classifier based on KDIGO Guidelines
 *
 * Classifies kidney function into stages G1–G5 based on eGFR value.
 */

const CKD_STAGES = [
  {
    stage: 'G1',
    minEGFR: 90,
    label: 'Normal or High',
    color: '#00d4aa',
    severity: 1,
    recommendations: [
      'Maintain a healthy lifestyle with regular exercise.',
      'Follow a balanced diet low in sodium.',
      'Stay well hydrated.',
      'Monitor blood pressure regularly.',
      'Schedule annual kidney function check-ups.',
    ],
  },
  {
    stage: 'G2',
    minEGFR: 60,
    label: 'Mildly Decreased',
    color: '#7ecf4a',
    severity: 2,
    recommendations: [
      'Continue monitoring kidney function annually.',
      'Control blood pressure and blood sugar levels.',
      'Limit sodium intake to less than 2,300 mg/day.',
      'Avoid nephrotoxic medications (e.g., NSAIDs) without medical advice.',
      'Maintain a healthy weight.',
    ],
  },
  {
    stage: 'G3a',
    minEGFR: 45,
    label: 'Mild to Moderately Decreased',
    color: '#f0c929',
    severity: 3,
    recommendations: [
      'Consult a nephrologist for further evaluation.',
      'Monitor kidney function every 6 months.',
      'Manage cardiovascular risk factors actively.',
      'Limit protein intake as advised by your healthcare provider.',
      'Avoid potassium and phosphorus-rich foods if levels are elevated.',
      'Review all medications with your doctor.',
    ],
  },
  {
    stage: 'G3b',
    minEGFR: 30,
    label: 'Moderately to Severely Decreased',
    color: '#f09a29',
    severity: 4,
    recommendations: [
      'Regular nephrology follow-up is essential.',
      'Monitor kidney function every 3–6 months.',
      'Strict blood pressure control (target < 130/80 mmHg).',
      'Dietary modifications: limit sodium, potassium, and phosphorus.',
      'Assess and manage anemia if present.',
      'Avoid contrast dyes and nephrotoxic agents.',
      'Discuss future planning for kidney replacement therapy.',
    ],
  },
  {
    stage: 'G4',
    minEGFR: 15,
    label: 'Severely Decreased',
    color: '#e85d3a',
    severity: 5,
    recommendations: [
      'Urgent nephrology referral if not already under care.',
      'Monitor kidney function every 1–3 months.',
      'Prepare for potential dialysis or transplant.',
      'Strict dietary management under dietitian supervision.',
      'Manage complications: anemia, bone disease, acidosis.',
      'Discuss advance care planning and kidney replacement options.',
      'Avoid all nephrotoxic substances.',
    ],
  },
  {
    stage: 'G5',
    minEGFR: 0,
    label: 'Kidney Failure',
    color: '#d42020',
    severity: 6,
    recommendations: [
      'Immediate nephrology care is critical.',
      'Initiate or prepare for dialysis or kidney transplant evaluation.',
      'Close monitoring of fluid balance and electrolytes.',
      'Comprehensive management of all complications.',
      'Nutritional support with renal dietitian.',
      'Psychosocial support and counselling.',
      'Coordinate with transplant team if eligible.',
    ],
  },
];

/**
 * Classify CKD stage based on eGFR value.
 * @param {number} egfr – estimated GFR in mL/min/1.73 m²
 * @returns {Object} CKD stage information
 */
export function classifyCKD(egfr) {
  if (egfr == null || isNaN(egfr)) {
    throw new Error('Invalid eGFR value.');
  }

  for (const stage of CKD_STAGES) {
    if (egfr >= stage.minEGFR) {
      return { ...stage };
    }
  }

  // Fallback (should not reach here)
  return { ...CKD_STAGES[CKD_STAGES.length - 1] };
}

/**
 * Get all CKD stages (for reference display).
 * @returns {Array} all stage definitions
 */
export function getAllStages() {
  return CKD_STAGES.map((s) => ({ ...s }));
}
