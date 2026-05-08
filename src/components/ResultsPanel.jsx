import './ResultsPanel.css';
import { generateReport } from '../utils/pdfGenerator';

const GAUGE_SEGMENTS = [
  { stage: 'G5', min: 0, max: 15, color: '#d42020', range: '<15' },
  { stage: 'G4', min: 15, max: 30, color: '#e85d3a', range: '15–29' },
  { stage: 'G3b', min: 30, max: 45, color: '#f09a29', range: '30–44' },
  { stage: 'G3a', min: 45, max: 60, color: '#f0c929', range: '45–59' },
  { stage: 'G2', min: 60, max: 90, color: '#7ecf4a', range: '60–89' },
  { stage: 'G1', min: 90, max: 120, color: '#00d4aa', range: '≥90' },
];

const MAX_SCALE = 120;

/**
 * ResultsPanel — Displays eGFR results, CKD stage, recommendations, and PDF download.
 */
export default function ResultsPanel({
  creatinine,
  egfr,
  ckdStage,
  userInfo,
  onReset,
}) {
  const markerPercent = Math.min(Math.max((egfr / MAX_SCALE) * 100, 1), 99);

  const handleDownload = () => {
    generateReport({
      age: userInfo.age,
      sex: userInfo.sex,
      weight: userInfo.weight,
      height: userInfo.height,
      creatinineValue: creatinine.value,
      creatinineUnit: creatinine.unit,
      egfr,
      ckdStage,
    });
  };

  return (
    <div className="results-panel">
      {/* Header */}
      <div className="results-header">
        <h1>Your Results</h1>
        <p>Kidney health assessment based on CKD-EPI 2021 equation</p>
      </div>

      {/* eGFR Hero */}
      <div className="egfr-hero glass-card" id="egfr-hero">
        <div className="egfr-value-container">
          <div className="egfr-label">Estimated GFR</div>
          <div className="egfr-value" style={{ color: ckdStage.color }}>
            {egfr}
          </div>
          <div className="egfr-unit">mL/min/1.73 m²</div>
        </div>
        <div
          className="ckd-badge"
          style={{
            background: `${ckdStage.color}15`,
            border: `1px solid ${ckdStage.color}40`,
            color: ckdStage.color,
          }}
        >
          <span
            className="ckd-badge-dot"
            style={{ background: ckdStage.color }}
          />
          Stage {ckdStage.stage} — {ckdStage.label}
        </div>
      </div>

      {/* Gauge */}
      <div className="gauge-section glass-card">
        <div className="gauge-title">eGFR Scale</div>
        <div className="gauge-bar-container">
          <div className="gauge-marker" style={{ left: `${markerPercent}%` }}>
            <div className="gauge-marker-value">{egfr}</div>
            <div className="gauge-marker-arrow" />
          </div>
          <div className="gauge-bar">
            {GAUGE_SEGMENTS.map((seg) => {
              const widthPercent =
                ((seg.max - seg.min) / MAX_SCALE) * 100;
              return (
                <div
                  key={seg.stage}
                  className="gauge-segment"
                  style={{
                    width: `${widthPercent}%`,
                    background: seg.color,
                  }}
                  title={`${seg.stage}: ${seg.range}`}
                />
              );
            })}
          </div>
          <div className="gauge-labels">
            {GAUGE_SEGMENTS.map((seg) => (
              <div key={seg.stage} className="gauge-label-item">
                <span className="gauge-label-stage">{seg.stage}</span>
                <span className="gauge-label-range">{seg.range}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Info Cards */}
      <div className="info-cards">
        <div className="info-card glass-card">
          <div className="info-card-label">Serum Creatinine</div>
          <div className="info-card-value">
            {creatinine.value}{' '}
            <span className="info-card-unit">{creatinine.unit}</span>
          </div>
        </div>
        <div className="info-card glass-card">
          <div className="info-card-label">CKD Stage</div>
          <div className="info-card-value" style={{ color: ckdStage.color }}>
            {ckdStage.stage}
          </div>
        </div>
        <div className="info-card glass-card">
          <div className="info-card-label">Age</div>
          <div className="info-card-value">
            {userInfo.age} <span className="info-card-unit">years</span>
          </div>
        </div>
        <div className="info-card glass-card">
          <div className="info-card-label">Equation</div>
          <div className="info-card-value" style={{ fontSize: 'var(--font-sm)' }}>
            CKD-EPI 2021
          </div>
        </div>
      </div>

      {/* Recommendations */}
      <div className="recommendations-section glass-card">
        <div className="recommendations-title">
          <span>💡</span> Health Recommendations (KDIGO Guidelines)
        </div>
        {ckdStage.recommendations.map((rec, idx) => (
          <div
            key={idx}
            className="recommendation-item"
            style={{ animationDelay: `${0.1 * (idx + 1)}s` }}
          >
            <span
              className="recommendation-bullet"
              style={{ background: ckdStage.color }}
            />
            <span className="recommendation-text">{rec}</span>
          </div>
        ))}
      </div>

      {/* Disclaimer */}
      <div className="disclaimer-section">
        <span className="disclaimer-icon">⚠️</span>
        <p className="disclaimer-text">
          This report is for educational purposes only and is not a medical
          diagnosis. Please consult a healthcare professional for proper
          evaluation and treatment.
        </p>
      </div>

      {/* Actions */}
      <div className="results-actions">
        <button
          className="btn-primary"
          onClick={handleDownload}
          id="download-pdf-btn"
        >
          📥 Download PDF Report
        </button>
        <button
          className="btn-secondary"
          onClick={onReset}
          id="new-analysis-btn"
        >
          🔄 New Analysis
        </button>
      </div>
    </div>
  );
}
