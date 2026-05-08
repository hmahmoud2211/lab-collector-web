/**
 * PDF Report Generator
 *
 * Generates a professional kidney health report using jsPDF.
 * Excludes personally identifiable information (email) for anonymization.
 */

import { jsPDF } from 'jspdf';
import { getAllStages } from './ckdClassifier';

const DISCLAIMER =
  'This report is for educational purposes only and is not a medical diagnosis. Please consult a healthcare professional for proper evaluation and treatment.';

/**
 * Generate a downloadable PDF kidney health report.
 *
 * @param {Object} params
 * @param {number} params.age
 * @param {string} params.sex
 * @param {number} params.weight
 * @param {number} params.height
 * @param {number} params.creatinineValue
 * @param {string} params.creatinineUnit
 * @param {number} params.egfr
 * @param {Object} params.ckdStage  – from classifyCKD()
 */
export function generateReport({
  age,
  sex,
  weight,
  height,
  creatinineValue,
  creatinineUnit,
  egfr,
  ckdStage,
}) {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 20;
  const contentWidth = pageWidth - margin * 2;
  let y = 20;

  // ── Helpers ──────────────────────────────────────────────
  const addLine = () => {
    doc.setDrawColor(0, 212, 170);
    doc.setLineWidth(0.5);
    doc.line(margin, y, pageWidth - margin, y);
    y += 8;
  };

  const addSectionTitle = (title) => {
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(0, 180, 160);
    doc.text(title, margin, y);
    y += 8;
  };

  const addKeyValue = (key, value) => {
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(60, 60, 60);
    doc.text(`${key}:`, margin, y);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(80, 80, 80);
    doc.text(String(value), margin + 55, y);
    y += 7;
  };

  const checkPageBreak = (needed = 30) => {
    if (y + needed > doc.internal.pageSize.getHeight() - 20) {
      doc.addPage();
      y = 20;
    }
  };

  // ── Header ───────────────────────────────────────────────
  doc.setFillColor(10, 14, 39);
  doc.rect(0, 0, pageWidth, 45, 'F');

  doc.setFontSize(22);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(0, 212, 170);
  doc.text('Kidney Health Report', pageWidth / 2, 22, { align: 'center' });

  doc.setFontSize(10);
  doc.setTextColor(160, 170, 200);
  doc.text(
    `Generated on ${new Date().toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })}`,
    pageWidth / 2,
    33,
    { align: 'center' }
  );

  y = 55;

  // ── Patient Summary ──────────────────────────────────────
  addSectionTitle('Patient Summary');
  addKeyValue('Age', `${age} years`);
  addKeyValue('Sex', sex.charAt(0).toUpperCase() + sex.slice(1));
  addKeyValue('Weight', `${weight} kg`);
  addKeyValue('Height', `${height} cm`);
  const bmi = (weight / ((height / 100) ** 2)).toFixed(1);
  addKeyValue('BMI', `${bmi} kg/m²`);
  y += 4;
  addLine();

  // ── Lab Results ──────────────────────────────────────────
  addSectionTitle('Lab Results');
  addKeyValue('Serum Creatinine', `${creatinineValue} ${creatinineUnit}`);
  y += 4;
  addLine();

  // ── eGFR & CKD Stage ────────────────────────────────────
  addSectionTitle('Kidney Function Assessment');
  addKeyValue('Estimated GFR (eGFR)', `${egfr} mL/min/1.73 m²`);
  addKeyValue('CKD Stage', `${ckdStage.stage} — ${ckdStage.label}`);
  addKeyValue('Equation Used', 'CKD-EPI 2021 (Race-Free)');
  y += 4;
  addLine();

  // ── eGFR Visual Scale ────────────────────────────────────
  checkPageBreak(40);
  addSectionTitle('eGFR Scale');

  const stages = getAllStages();
  const barHeight = 10;
  const barWidth = contentWidth;
  const barX = margin;

  // Draw segmented bar
  const segmentWidths = [
    { min: 0, max: 15, color: [212, 32, 32] },
    { min: 15, max: 30, color: [232, 93, 58] },
    { min: 30, max: 45, color: [240, 154, 41] },
    { min: 45, max: 60, color: [240, 201, 41] },
    { min: 60, max: 90, color: [126, 207, 74] },
    { min: 90, max: 120, color: [0, 212, 170] },
  ];

  const maxScale = 120;
  segmentWidths.forEach((seg) => {
    const x = barX + (seg.min / maxScale) * barWidth;
    const w = ((seg.max - seg.min) / maxScale) * barWidth;
    doc.setFillColor(...seg.color);
    doc.roundedRect(x, y, w, barHeight, 1, 1, 'F');
  });

  // Draw marker for current eGFR
  const markerX = barX + (Math.min(egfr, maxScale) / maxScale) * barWidth;
  doc.setFillColor(10, 14, 39);
  doc.triangle(
    markerX,
    y - 2,
    markerX - 3,
    y - 7,
    markerX + 3,
    y - 7,
    'F'
  );
  doc.setFontSize(8);
  doc.setTextColor(10, 14, 39);
  doc.text(`${egfr}`, markerX, y - 9, { align: 'center' });

  // Labels below bar
  y += barHeight + 5;
  doc.setFontSize(7);
  doc.setTextColor(100, 100, 100);
  ['G5', 'G4', 'G3b', 'G3a', 'G2', 'G1'].forEach((label, i) => {
    const seg = segmentWidths[i];
    const cx = barX + ((seg.min + seg.max) / 2 / maxScale) * barWidth;
    doc.text(label, cx, y, { align: 'center' });
  });
  y += 12;
  addLine();

  // ── Recommendations ──────────────────────────────────────
  checkPageBreak(60);
  addSectionTitle('Health Recommendations (KDIGO Guidelines)');

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(60, 60, 60);

  ckdStage.recommendations.forEach((rec) => {
    checkPageBreak(12);
    const lines = doc.splitTextToSize(`•  ${rec}`, contentWidth - 5);
    doc.text(lines, margin + 5, y);
    y += lines.length * 6;
  });

  y += 8;
  addLine();

  // ── Disclaimer ───────────────────────────────────────────
  checkPageBreak(30);
  addSectionTitle('⚠  Medical Disclaimer');

  doc.setFontSize(9);
  doc.setFont('helvetica', 'italic');
  doc.setTextColor(180, 80, 80);
  const disclaimerLines = doc.splitTextToSize(DISCLAIMER, contentWidth);
  doc.text(disclaimerLines, margin, y);
  y += disclaimerLines.length * 5 + 10;

  // ── Footer ───────────────────────────────────────────────
  doc.setFontSize(8);
  doc.setTextColor(160, 160, 160);
  doc.text(
    'Generated by Kidney Health Report Generator — For Research Purposes Only',
    pageWidth / 2,
    doc.internal.pageSize.getHeight() - 10,
    { align: 'center' }
  );

  // Save
  doc.save('Kidney_Health_Report.pdf');
}
