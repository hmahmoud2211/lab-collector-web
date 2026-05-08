import { useState, useRef } from 'react';
import './LabForm.css';

const ACCEPTED_TYPES = [
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/jpg',
  'text/csv',
];

const ACCEPTED_EXT = '.pdf,.png,.jpg,.jpeg,.csv';

function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1048576).toFixed(1)} MB`;
}

/**
 * LabForm — File upload + user information form.
 */
export default function LabForm({ onSubmit, isLoading, error, onClearError }) {
  const [file, setFile] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [formValues, setFormValues] = useState({
    email: '',
    weight: '',
    height: '',
    age: '',
    sex: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const fileInputRef = useRef(null);

  // ── File Handling ──────────────────────────────────────
  const handleFile = (f) => {
    if (!f) return;
    if (!ACCEPTED_TYPES.includes(f.type) && !f.name.match(/\.(pdf|png|jpe?g|csv)$/i)) {
      setFieldErrors((prev) => ({
        ...prev,
        file: 'Unsupported file type. Please upload a PDF, image, or CSV file.',
      }));
      return;
    }
    if (f.size > 10 * 1024 * 1024) {
      setFieldErrors((prev) => ({ ...prev, file: 'File size must be under 10 MB.' }));
      return;
    }
    setFile(f);
    setFieldErrors((prev) => ({ ...prev, file: undefined }));
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragActive(false);
    if (e.dataTransfer.files?.[0]) handleFile(e.dataTransfer.files[0]);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setDragActive(true);
  };

  const handleDragLeave = () => setDragActive(false);

  const removeFile = (e) => {
    e.stopPropagation();
    setFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // ── Form Values ────────────────────────────────────────
  const handleChange = (field) => (e) => {
    setFormValues((prev) => ({ ...prev, [field]: e.target.value }));
    setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    if (error) onClearError?.();
  };

  // ── Validation ─────────────────────────────────────────
  const validate = () => {
    const errors = {};

    if (!file) errors.file = 'Please upload your lab results file.';

    if (!formValues.email.trim()) {
      errors.email = 'Email is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formValues.email.trim())) {
      errors.email = 'Please enter a valid email address.';
    }

    if (!formValues.weight || isNaN(formValues.weight) || Number(formValues.weight) <= 0) {
      errors.weight = 'Enter a valid weight.';
    } else if (Number(formValues.weight) > 500) {
      errors.weight = 'Weight seems too high.';
    }

    if (!formValues.height || isNaN(formValues.height) || Number(formValues.height) <= 0) {
      errors.height = 'Enter a valid height.';
    } else if (Number(formValues.height) > 300) {
      errors.height = 'Height seems too high.';
    }

    if (!formValues.age || isNaN(formValues.age) || Number(formValues.age) <= 0) {
      errors.age = 'Enter a valid age.';
    } else if (Number(formValues.age) > 150) {
      errors.age = 'Age seems too high.';
    }

    if (!formValues.sex) errors.sex = 'Please select your sex.';

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // ── Submit ─────────────────────────────────────────────
  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;
    onSubmit({
      file,
      email: formValues.email.trim(),
      weight: Number(formValues.weight),
      height: Number(formValues.height),
      age: Number(formValues.age),
      sex: formValues.sex,
    });
  };

  return (
    <form className="lab-form" onSubmit={handleSubmit} noValidate>
      {/* Header */}
      <div className="lab-form-header">
        <h1>Kidney Health Report</h1>
        <p>Upload your lab results to generate a comprehensive kidney health assessment</p>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="error-banner" role="alert">
          <span className="error-banner-icon">⚠️</span>
          <span className="error-banner-text">{error}</span>
          <button
            type="button"
            className="error-banner-close"
            onClick={onClearError}
            aria-label="Dismiss error"
          >
            ×
          </button>
        </div>
      )}

      {/* File Upload */}
      <div className="form-section">
        <div className="form-section-title">
          <span>📄</span> Lab Results File
        </div>
        <div
          className={`upload-zone ${dragActive ? 'drag-active' : ''} ${file ? 'has-file' : ''}`}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onClick={() => fileInputRef.current?.click()}
          id="upload-zone"
        >
          <input
            ref={fileInputRef}
            type="file"
            accept={ACCEPTED_EXT}
            onChange={(e) => handleFile(e.target.files?.[0])}
            aria-label="Upload lab results"
            id="file-input"
          />
          {!file ? (
            <>
              <div className="upload-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="17,8 12,3 7,8" />
                  <line x1="12" y1="3" x2="12" y2="15" />
                </svg>
              </div>
              <div className="upload-title">
                Drop your lab file here or click to browse
              </div>
              <div className="upload-subtitle">
                Supports PDF, PNG, JPG, CSV — Max 10 MB
              </div>
            </>
          ) : (
            <>
              <div className="upload-icon" style={{ background: 'rgba(0,212,170,0.15)' }}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 6L9 17l-5-5" />
                </svg>
              </div>
              <div className="upload-title">File Selected</div>
              <div className="upload-file-info">
                <span className="file-name">{file.name}</span>
                <span className="file-size">{formatFileSize(file.size)}</span>
                <button
                  type="button"
                  className="remove-file"
                  onClick={removeFile}
                  aria-label="Remove file"
                >
                  ✕
                </button>
              </div>
            </>
          )}
        </div>
        {fieldErrors.file && <div className="form-error">{fieldErrors.file}</div>}
      </div>

      {/* User Information */}
      <div className="form-section">
        <div className="form-section-title">
          <span>👤</span> Your Information
        </div>
        <div className="form-grid">
          {/* Email */}
          <div className="form-group full-width">
            <label className="input-label" htmlFor="email">Email Address</label>
            <input
              id="email"
              type="email"
              className={`input-field ${fieldErrors.email ? 'error' : ''}`}
              placeholder="your@email.com"
              value={formValues.email}
              onChange={handleChange('email')}
              autoComplete="email"
            />
            {fieldErrors.email && <div className="form-error">{fieldErrors.email}</div>}
          </div>

          {/* Weight */}
          <div className="form-group">
            <label className="input-label" htmlFor="weight">Weight (kg)</label>
            <input
              id="weight"
              type="number"
              className={`input-field ${fieldErrors.weight ? 'error' : ''}`}
              placeholder="e.g. 70"
              value={formValues.weight}
              onChange={handleChange('weight')}
              min="1"
              max="500"
            />
            {fieldErrors.weight && <div className="form-error">{fieldErrors.weight}</div>}
          </div>

          {/* Height */}
          <div className="form-group">
            <label className="input-label" htmlFor="height">Height (cm)</label>
            <input
              id="height"
              type="number"
              className={`input-field ${fieldErrors.height ? 'error' : ''}`}
              placeholder="e.g. 175"
              value={formValues.height}
              onChange={handleChange('height')}
              min="1"
              max="300"
            />
            {fieldErrors.height && <div className="form-error">{fieldErrors.height}</div>}
          </div>

          {/* Age */}
          <div className="form-group">
            <label className="input-label" htmlFor="age">Age (years)</label>
            <input
              id="age"
              type="number"
              className={`input-field ${fieldErrors.age ? 'error' : ''}`}
              placeholder="e.g. 45"
              value={formValues.age}
              onChange={handleChange('age')}
              min="1"
              max="150"
            />
            {fieldErrors.age && <div className="form-error">{fieldErrors.age}</div>}
          </div>

          {/* Sex */}
          <div className="form-group">
            <label className="input-label" htmlFor="sex">Biological Sex</label>
            <select
              id="sex"
              className={`input-field ${fieldErrors.sex ? 'error' : ''}`}
              value={formValues.sex}
              onChange={handleChange('sex')}
            >
              <option value="">Select...</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
            </select>
            {fieldErrors.sex && <div className="form-error">{fieldErrors.sex}</div>}
          </div>
        </div>
      </div>

      {/* Submit */}
      <div className="form-submit">
        <button
          type="submit"
          className="btn-primary"
          disabled={isLoading}
          id="submit-btn"
        >
          {isLoading ? (
            <>
              <span className="spinner-inline"></span>
              Analyzing...
            </>
          ) : (
            <>
              🔬 Analyze Lab Results
            </>
          )}
        </button>
      </div>
    </form>
  );
}
