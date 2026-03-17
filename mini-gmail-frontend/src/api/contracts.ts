export type BackendFolder = {
  id: string;
  name: string;
  order: number;
};

export type BackendEmailFolder = {
  folderId?: string;
  folder?: BackendFolder;
};

export type BackendEmail = {
  id: string;
  from: string;
  to: string;
  subject: string;
  body: string;
  createdAt: string;
  isRead: boolean;
  folders?: BackendEmailFolder[];
};

export type BackendRecipient = {
  id: string;
  email: string;
};
