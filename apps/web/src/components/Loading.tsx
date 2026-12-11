export function Spinner({ label = "Chargement…" }: { label?: string }) {
  return (
    <span className="spinner-wrap" role="status">
      <span className="spinner" aria-hidden="true" />
      <span className="sr-only">{label}</span>
    </span>
  );
}

export function LoadingScreen({ label }: { label?: string }) {
  return (
    <div className="loading-screen">
      <Spinner label={label} />
      {label ? <p>{label}</p> : null}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="error-state" role="alert">
      <p>{message}</p>
      {onRetry ? (
        <button type="button" className="button button-secondary" onClick={onRetry}>
          Réessayer
        </button>
      ) : null}
    </div>
  );
}
