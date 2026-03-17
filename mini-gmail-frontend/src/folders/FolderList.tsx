import { type DragEvent, type FormEvent, useEffect, useState } from "react";
import type { Folder, FolderId } from "../api";

type FolderListProps = {
  folders: Folder[];
  activeFolderId: FolderId;
  onSelectFolder: (folderId: FolderId) => void;
  onCreateFolder: (name: string) => Promise<void>;
  onRenameFolder: (folderId: FolderId, name: string) => Promise<void>;
  onDeleteFolder: (folderId: FolderId) => Promise<void>;
  getDropBind: (folderId: FolderId) => {
    onDragOver: (event: DragEvent<HTMLButtonElement>) => void;
    onDrop: (event: DragEvent<HTMLButtonElement>) => void;
  };
};

const LOCKED_FOLDERS = new Set(["inbox", "sent"]);

export function FolderList({
  folders,
  activeFolderId,
  onSelectFolder,
  onCreateFolder,
  onRenameFolder,
  onDeleteFolder,
  getDropBind,
}: FolderListProps) {
  const [newFolderName, setNewFolderName] = useState("");
  const [editingName, setEditingName] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const selectedFolder = folders.find((folder) => folder.id === activeFolderId) ?? null;
  const canManageSelectedFolder =
    selectedFolder !== null && !LOCKED_FOLDERS.has(selectedFolder.name.toLowerCase());

  useEffect(() => {
    setEditingName(selectedFolder?.name ?? "");
  }, [selectedFolder?.id, selectedFolder?.name]);

  const handleCreate = async (event: FormEvent) => {
    event.preventDefault();
    const name = newFolderName.trim();
    if (!name) {
      return;
    }

    setIsSubmitting(true);
    try {
      await onCreateFolder(name);
      setNewFolderName("");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRename = async (event: FormEvent) => {
    event.preventDefault();
    const name = editingName.trim();
    if (!name || !selectedFolder) {
      return;
    }

    setIsSubmitting(true);
    try {
      await onRenameFolder(selectedFolder.id, name);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="folder-list">
      <form className="folder-create" onSubmit={handleCreate}>
        <input
          type="text"
          value={newFolderName}
          onChange={(event) => setNewFolderName(event.target.value)}
          placeholder="Create folder"
          disabled={isSubmitting}
        />
        <button className="button button-primary" type="submit" disabled={isSubmitting || !newFolderName.trim()}>
          Add
        </button>
      </form>
      {folders.map((folder) => (
        <button
          key={folder.id}
          type="button"
          className={folder.id === activeFolderId ? "active" : ""}
          onClick={() => {
            onSelectFolder(folder.id);
            setEditingName(folder.name);
          }}
          {...getDropBind(folder.id)}
        >
          <span className="folder-list__name">{folder.name}</span>
          <span className="folder-list__count">{folder.count}</span>
        </button>
      ))}
      <div className="folder-manager">
        <div className="folder-manager__header">
          <p className="eyebrow">Folder Control</p>
          <h3>{selectedFolder?.name ?? "Select a folder"}</h3>
        </div>
        {selectedFolder ? (
          canManageSelectedFolder ? (
            <>
              <form className="folder-rename" onSubmit={handleRename}>
                <input
                  type="text"
                  value={editingName}
                  onChange={(event) => setEditingName(event.target.value)}
                  disabled={isSubmitting}
                  placeholder="Folder name"
                />
                <button type="submit" disabled={isSubmitting || !editingName.trim()}>
                  Save name
                </button>
              </form>
              <button
                type="button"
                className="folder-action folder-action-danger folder-action-block"
                onClick={() => void onDeleteFolder(selectedFolder.id)}
                disabled={isSubmitting}
              >
                Delete folder
              </button>
            </>
          ) : (
            <p className="folder-manager__note">
              Inbox and Sent are locked. Select a custom folder to rename or delete it.
            </p>
          )
        ) : (
          <p className="folder-manager__note">Choose a folder from the list to manage it here.</p>
        )}
      </div>
    </div>
  );
}


