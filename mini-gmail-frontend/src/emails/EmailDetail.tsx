import type { Email } from "../api";

type EmailDetailProps = {
  email: Email | null;
  canRemoveFromFolder?: boolean;
  onRemoveFromFolder?: () => void;
};

export function EmailDetail({ email, canRemoveFromFolder = false, onRemoveFromFolder }: EmailDetailProps) {
  if (!email) {
    return <div className="email-detail empty">Select an email to view details.</div>;
  }

  return (
    <div className="email-detail">
      <div className="email-detail__hero">
        <div className="email-detail__avatar" aria-hidden="true">
          {email.from.charAt(0).toUpperCase()}
        </div>
        <div>
          <h3>{email.subject}</h3>
          <p className="email-detail__subtitle">A focused view of the selected conversation.</p>
        </div>
      </div>
      <div className="email-meta-grid">
        <div className="email-meta-card">
          <span>From</span>
          <strong>{email.from}</strong>
        </div>
        <div className="email-meta-card">
          <span>To</span>
          <strong>{email.to}</strong>
        </div>
        <div className="email-meta-card">
          <span>Received</span>
          <strong>{new Date(email.date).toLocaleString()}</strong>
        </div>
      </div>
      <div className="email-body">{email.body}</div>
      {canRemoveFromFolder && onRemoveFromFolder ? (
        <div className="email-detail__actions">
          <button type="button" className="button button-secondary" onClick={onRemoveFromFolder}>
            Remove from this folder
          </button>
        </div>
      ) : null}
    </div>
  );
}
