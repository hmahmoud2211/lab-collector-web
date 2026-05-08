import { useState } from 'react';
import './App.css';

import ConsentGate from './components/ConsentGate';
import LabForm from './components/LabForm';
import LoadingSpinner from './components/LoadingSpinner';
import ResultsPanel from './components/ResultsPanel';

import { submitLabData } from './services/webhookService';
import { calculateEGFR } from './utils/egfrCalculator';
import { classifyCKD } from './utils/ckdClassifier';

/**
 * App — Main application shell.
 *
 * Flow: Consent Gate → Lab Form → Loading → Results Panel
 */
export default function App() {
  const [hasConsented, setHasConsented] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [results, setResults] = useState(null);
  const [userInfo, setUserInfo] = useState(null);
  const [pageProgress, setPageProgress] = useState(null); // { current, total }

  // ── Handle form submission ─────────────────────────────
  const handleSubmit = async (formData) => {
    setIsLoading(true);
    setError(null);
    setPageProgress(null);

    try {
      // 1. Save file securely to Neon Database via our Netlify function
      const dbFormData = new FormData();
      dbFormData.append('file', formData.file);
      dbFormData.append('email', formData.email);
      dbFormData.append('weight', String(formData.weight));
      dbFormData.append('height', String(formData.height));
      dbFormData.append('age', String(formData.age));
      dbFormData.append('sex', formData.sex);

      const dbResponse = await fetch('/api/saveLabFile', {
        method: 'POST',
        body: dbFormData,
      });

      if (!dbResponse.ok) {
        const errData = await dbResponse.json().catch(() => ({}));
        throw new Error(`Database error: ${errData.error || 'Failed to save file to database'}`);
      }

      // 2. Send data to n8n webhook (PDFs are split page-by-page)
      const response = await submitLabData({
        ...formData,
        onPageProgress: (current, total) => setPageProgress({ current, total }),
      });
      const { creatinine } = response;

      // 3. Calculate eGFR
      const egfr = calculateEGFR({
        creatinine: creatinine.value,
        creatinineUnit: creatinine.unit,
        age: formData.age,
        sex: formData.sex,
      });

      // 4. Classify CKD stage
      const ckdStage = classifyCKD(egfr);

      // 5. Store results
      setResults({ creatinine, egfr, ckdStage });
      setUserInfo({
        age: formData.age,
        sex: formData.sex,
        weight: formData.weight,
        height: formData.height,
      });
    } catch (err) {
      setError(err.message || 'An unexpected error occurred. Please try again.');
    } finally {
      setIsLoading(false);
      setPageProgress(null);
    }
  };

  // ── Reset to form ──────────────────────────────────────
  const handleReset = () => {
    setResults(null);
    setUserInfo(null);
    setError(null);
  };

  // ── Render ─────────────────────────────────────────────
  return (
    <>
      {/* Consent Gate — blocks everything until accepted */}
      {!hasConsented && (
        <ConsentGate onConsent={() => setHasConsented(true)} />
      )}

      <div className="app">
        {/* Navigation */}
        <nav className="app-nav">
          <div className="app-logo">
            <div className="app-logo-icon">🩺</div>
            <span>KidneyCheck</span>
          </div>
          <div className="app-nav-badge">
            <span className="app-nav-badge-dot" />
            Research Tool
          </div>
        </nav>

        {/* Main Content */}
        <main className="app-main">
          <div className="app-content">
            {isLoading ? (
              <LoadingSpinner pageProgress={pageProgress} />
            ) : results ? (
              <ResultsPanel
                creatinine={results.creatinine}
                egfr={results.egfr}
                ckdStage={results.ckdStage}
                userInfo={userInfo}
                onReset={handleReset}
              />
            ) : (
              <LabForm
                onSubmit={handleSubmit}
                isLoading={isLoading}
                error={error}
                onClearError={() => setError(null)}
              />
            )}
          </div>
        </main>

        {/* Footer */}
        <footer className="app-footer">
          <p>
            Kidney Health Report Generator — For Research &amp; Educational Purposes Only
          </p>
          <p style={{ marginTop: '4px' }}>
            eGFR calculated using the{' '}
            <a
              href="https://www.kidney.org/professionals/kdoqi/gfr_calculator"
              target="_blank"
              rel="noopener noreferrer"
            >
              CKD-EPI 2021 Equation
            </a>
          </p>
        </footer>
      </div>
    </>
  );
}
