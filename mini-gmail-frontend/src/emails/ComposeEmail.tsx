import { type FormEvent, useEffect, useState } from "react";
import type { Recipient, SendEmailInput } from "../api";

type ComposeEmailProps = {
  onSend: (payload: SendEmailInput) => Promise<void>;
  onSearchRecipients: (query: string) => Promise<Recipient[]>;
  onCancel: () => void;
};

export function ComposeEmail({ onSend, onSearchRecipients, onCancel }: ComposeEmailProps) {
  const [to, setTo] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [suggestions, setSuggestions] = useState<Recipient[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    const q = to.trim();
    if (!q || q.includes("@") === false) {
      setSuggestions([]);
      return;
    }

    const timeout = setTimeout(async () => {
      setIsSearching(true);
      try {
        const result = await onSearchRecipients(q);
        setSuggestions(result);
      } catch {
        setSuggestions([]);
      } finally {
        setIsSearching(false);
      }
    }, 250);

    return () => clearTimeout(timeout);
  }, [to, onSearchRecipients]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      await onSend({
        to: to.trim(),
        subject: subject.trim(),
        body: body.trim(),
      });
      setTo("");
      setSubject("");
      setBody("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Send email failed");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="compose-wrap">
      <form className="compose-form" onSubmit={handleSubmit}>
        <label className="field">
          <span>Recipient</span>
          <input
            type="email"
            placeholder="name@company.com"
            value={to}
            onChange={(e) => {
              setTo(e.target.value);
              setShowSuggestions(true);
            }}
            onFocus={() => setShowSuggestions(true)}
            required
          />
        </label>
        {showSuggestions && (isSearching || suggestions.length > 0) && (
          <div className="recipient-suggestions">
            {isSearching && <div className="recipient-item muted">Searching...</div>}
            {!isSearching &&
              suggestions.map((recipient) => (
                <button
                  key={recipient.id}
                  type="button"
                  className="recipient-item"
                  onClick={() => {
                    setTo(recipient.email);
                    setShowSuggestions(false);
                  }}
                >
                  {recipient.email}
                </button>
              ))}
          </div>
        )}
        <label className="field">
          <span>Subject</span>
          <input
            type="text"
            placeholder="Quarterly update"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            required
          />
        </label>
        <label className="field">
          <span>Message</span>
          <textarea
            placeholder="Write a clear, concise message..."
            value={body}
            onChange={(e) => setBody(e.target.value)}
            required
            rows={10}
          />
        </label>
        {error && <p className="error">{error}</p>}
        <div className="compose-actions">
          <button className="button button-secondary" type="button" onClick={onCancel} disabled={isSubmitting}>
            Cancel
          </button>
          <button className="button button-primary" type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Sending..." : "Send"}
          </button>
        </div>
      </form>
    </div>
  );
}
