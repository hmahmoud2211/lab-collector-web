import './LoadingSpinner.css';

/**
 * LoadingSpinner — Full-page loading state shown while n8n processes the lab file.
 * Shows page-by-page progress for multi-page PDFs.
 *
 * @param {{ pageProgress: { current: number, total: number } | null }} props
 */
export default function LoadingSpinner({ pageProgress }) {
  return (
    <div className="loading-overlay" id="loading-spinner">
      <div className="spinner-ring" />
      <div className="loading-text">Analyzing your lab results…</div>
      <div className="loading-subtext">
        {pageProgress && pageProgress.total > 1
          ? `Processing page ${pageProgress.current} of ${pageProgress.total}…`
          : 'Extracting creatinine data from your file. This may take a moment.'}
      </div>
      {pageProgress && pageProgress.total > 1 && (
        <div className="loading-progress-bar">
          <div
            className="loading-progress-fill"
            style={{ width: `${(pageProgress.current / pageProgress.total) * 100}%` }}
          />
        </div>
      )}
    </div>
  );
}
