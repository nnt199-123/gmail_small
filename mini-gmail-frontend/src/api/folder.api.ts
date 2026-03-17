import type { BackendFolder } from "./contracts";
import { emailApi } from "./email.api";
import { apiRequest } from "./http";

export type Folder = {
  id: string;
  name: string;
  count: number;
  order: number;
};

export type FolderInput = {
  name: string;
};

const SYSTEM_FOLDERS = ["Inbox", "Sent"];

function fetchFolders(): Promise<BackendFolder[]> {
  return apiRequest<BackendFolder[]>("/folders");
}

async function ensureSystemFolders() {
  let folders = await fetchFolders();
  const existing = new Set(folders.map((folder) => folder.name.toLowerCase()));
  const missing = SYSTEM_FOLDERS.filter((name) => !existing.has(name.toLowerCase()));

  if (!missing.length) {
    return folders;
  }

  await Promise.all(
    missing.map((name) =>
      apiRequest<BackendFolder>("/folders", {
        method: "POST",
        body: JSON.stringify({ name }),
      }),
    ),
  );

  folders = await fetchFolders();
  return folders;
}

function countEmailsByFolder(emails: Awaited<ReturnType<typeof emailApi.getAllEmails>>) {
  return emails.reduce<Record<string, number>>((counts, email) => {
    email.folderIds.forEach((folderId) => {
      counts[folderId] = (counts[folderId] ?? 0) + 1;
    });
    return counts;
  }, {});
}

export const folderApi = {
  async getFolders(): Promise<Folder[]> {
    const [folders, emails] = await Promise.all([ensureSystemFolders(), emailApi.getAllEmails()]);
    const countsByFolder = countEmailsByFolder(emails);

    return folders
      .slice()
      .sort((a, b) => a.order - b.order)
      .map((folder) => ({
        id: folder.id,
        name: folder.name,
        order: folder.order,
        count: countsByFolder[folder.id] ?? 0,
      }));
  },

  async createFolder(input: FolderInput): Promise<BackendFolder> {
    return apiRequest<BackendFolder>("/folders", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },

  async updateFolder(folderId: string, input: FolderInput): Promise<BackendFolder> {
    return apiRequest<BackendFolder>(`/folders/${folderId}`, {
      method: "PUT",
      body: JSON.stringify(input),
    });
  },

  async deleteFolder(folderId: string): Promise<void> {
    await apiRequest(`/folders/${folderId}`, {
      method: "DELETE",
    });
  },
};
