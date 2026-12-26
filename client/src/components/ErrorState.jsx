export default function ErrorState({ message, onRetry }) {
  return (
    <div className="message-state error-state" role="alert">
      <p>{message}</p>
      {onRetry && <button className="button button-secondary" onClick={onRetry}>Try again</button>}
    </div>
  );
}
