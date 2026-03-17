import type { BackendEmail } from "./contracts";
import { apiRequest } from "./http";

export type FolderId = string;

export type Email = {
  id: string;
  from: string;
  to: string;
  subject: string;
  body: string;
  date: string;
  folderId: FolderId;
  folderIds: FolderId[];
  read: boolean;
};

export type SendEmailInput = {
  to: string;
  subject: string;
  body: string;
};

function fetchRawEmails(): Promise<BackendEmail[]> {
  return apiRequest<BackendEmail[]>("/emails");
}

function resolveFolderId(email: BackendEmail): FolderId {
  const relation = email.folders?.find((entry) => entry.folderId || entry.folder?.id);
  return relation?.folderId ?? relation?.folder?.id ?? "";
}

function resolveFolderIds(email: BackendEmail): FolderId[] {
  return (email.folders ?? [])
    .map((entry) => entry.folderId ?? entry.folder?.id ?? "")
    .filter((folderId): folderId is FolderId => folderId.length > 0);
}

function normalizeEmail(email: BackendEmail): Email {
  const folderIds = resolveFolderIds(email);

  return {
    id: email.id,
    from: email.from,
    to: email.to,
    subject: email.subject,
    body: email.body,
    date: email.createdAt,
    folderId: resolveFolderId(email),
    folderIds,
    read: email.isRead,
  };
}

function sortByNewest(first: Email, second: Email) {
  return +new Date(second.date) - +new Date(first.date);
}

export const emailApi = {
  async getEmails(folderId: FolderId): Promise<Email[]> {
    const emails = await this.getAllEmails();
    return emails.filter((email) => email.folderIds.includes(folderId));
  },

  async getEmailById(id: string): Promise<Email | null> {
    const emails = await this.getAllEmails();
    return emails.find((email) => email.id === id) ?? null;
  },

  async markAsRead(id: string): Promise<void> {
    await apiRequest(`/emails/${id}/read`, {
      method: "PATCH",
    });
  },

  async moveEmail(id: string, sourceFolderId: FolderId, targetFolder: FolderId): Promise<void> {
    await apiRequest(`/emails/${id}/move`, {
      method: "PATCH",
      body: JSON.stringify({ folderId: targetFolder, sourceFolderId }),
    });
  },

  async removeFromFolder(id: string, folderId: FolderId): Promise<void> {
    await apiRequest(`/emails/${id}/folders/${folderId}/remove`, {
      method: "PATCH",
    });
  },

  async getAllEmails(): Promise<Email[]> {
    const rawEmails = await fetchRawEmails();
    return rawEmails.map(normalizeEmail).sort(sortByNewest);
  },

  async sendEmail(input: SendEmailInput): Promise<void> {
    await apiRequest("/emails", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },
};
