export default function LoadingState({ label = 'Loading notifications...', variant = 'message' }) {
  if (variant === 'jobs') {
    return (
      <div className="skeleton-grid" role="status" aria-label={label}>
        {Array.from({ length: 4 }, (_, index) => (
          <div className="skeleton-card" key={index} aria-hidden="true">
            <span className="skeleton-line skeleton-chip" />
            <span className="skeleton-line skeleton-title" />
            <span className="skeleton-line skeleton-copy" />
            <span className="skeleton-line skeleton-copy skeleton-copy-short" />
            <span className="skeleton-line skeleton-action" />
          </div>
        ))}
      </div>
    );
  }
  return <p className="message-state" role="status">{label}</p>;
}
