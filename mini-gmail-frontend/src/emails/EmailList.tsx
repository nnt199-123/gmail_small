import type { DragEvent } from "react";
import { EmailItem } from "./EmailItem";
import type { Email } from "../api";

type EmailListProps = {
  emails: Email[];
  selectedEmailId: string | null;
  onSelectEmail: (id: string) => void;
  getDragBind: (
    emailId: string,
    sourceFolderId: string,
  ) => {
    draggable: true;
    onDragStart: (event: DragEvent<HTMLDivElement>) => void;
  };
  activeFolderId: string;
};

export function EmailList({ emails, selectedEmailId, onSelectEmail, getDragBind, activeFolderId }: EmailListProps) {
  if (!emails.length) {
    return <div className="email-list empty">No emails in this folder.</div>;
  }

  return (
    <div className="email-list">
      {emails.map((email) => (
        <EmailItem
          key={email.id}
          email={email}
          selected={selectedEmailId === email.id}
          onSelect={onSelectEmail}
          dragBind={getDragBind(email.id, activeFolderId)}
        />
      ))}
    </div>
  );
}


