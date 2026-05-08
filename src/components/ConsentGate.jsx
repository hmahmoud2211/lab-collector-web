import { useState } from 'react';
import './ConsentGate.css';

/**
 * ConsentGate — Full-screen consent modal.
 * Must be accepted before the user can interact with any part of the app.
 */
export default function ConsentGate({ onConsent }) {
  const [agreed, setAgreed] = useState(false);

  const handleContinue = () => {
    if (agreed) onConsent();
  };

  return (
    <div className="consent-overlay" id="consent-overlay">
      <div className="consent-modal glass-card" role="dialog" aria-modal="true" aria-labelledby="consent-title">
        {/* Shield icon */}
        <div className="consent-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          </svg>
        </div>

        <h1 className="consent-title" id="consent-title">
          Privacy &amp; Research Notice
        </h1>

        <div className="consent-notice">
          <strong>This data will be used for research purposes and will be completely anonymous.</strong>
          <br /><br />
          Your uploaded lab results and health information will be processed to generate a kidney health report. No personally identifiable information will be stored or shared.
        </div>

        <label className="consent-checkbox-wrapper" htmlFor="consent-checkbox">
          <input
            type="checkbox"
            id="consent-checkbox"
            className="consent-checkbox"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
          />
          <span className="consent-checkbox-label">
            I agree to the use of my anonymized data for research purposes. I understand that this tool is for educational use only and does not constitute medical advice.
          </span>
        </label>

        <button
          id="consent-agree-btn"
          className="btn-primary consent-btn"
          disabled={!agreed}
          onClick={handleContinue}
        >
          Agree &amp; Continue
        </button>

        <p className="consent-footer">
          🔒 Your data is transmitted securely and is never stored on our servers.
        </p>
      </div>
    </div>
  );
}
