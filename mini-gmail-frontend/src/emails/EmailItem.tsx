import type { DragEvent } from "react";
import type { Email } from "../api";

type EmailItemProps = {
  email: Email;
  selected: boolean;
  onSelect: (id: string) => void;
  dragBind: {
    draggable: true;
    onDragStart: (event: DragEvent<HTMLDivElement>) => void;
  };
};

export function EmailItem({ email, selected, onSelect, dragBind }: EmailItemProps) {
  const preview = email.body.replace(/\s+/g, " ").trim();

  return (
    <div
      className={`email-item ${selected ? "selected" : ""} ${email.read ? "read" : "unread"}`}
      onClick={() => onSelect(email.id)}
      {...dragBind}
    >
      <div className="email-item__avatar" aria-hidden="true">
        {email.from.charAt(0).toUpperCase()}
      </div>
      <div className="email-item__content">
        <div className="email-row">
          <strong>{email.subject}</strong>
          <span>{new Date(email.date).toLocaleDateString()}</span>
        </div>
        <div className="email-row email-row--secondary">
          <span>{email.from}</span>
        </div>
        <p className="email-preview">{preview || "No preview available."}</p>
      </div>
    </div>
  );
}


