import type { DragEvent } from "react";
import type { FolderId } from "../api";

type UseEmailDragDropArgs = {
  onMoveEmail: (emailId: string, sourceFolderId: FolderId, targetFolder: FolderId) => void;
};

export function useEmailDragDrop({ onMoveEmail }: UseEmailDragDropArgs) {
  const getDragBind = (emailId: string, sourceFolderId: FolderId) => ({
    draggable: true as const,
    onDragStart: (event: DragEvent<HTMLDivElement>) => {
      event.dataTransfer.setData("text/email-id", emailId);
      event.dataTransfer.setData("text/source-folder-id", sourceFolderId);
    },
  });

  const getDropBind = (folderId: FolderId) => ({
    onDragOver: (event: DragEvent<HTMLButtonElement>) => {
      event.preventDefault();
    },
    onDrop: (event: DragEvent<HTMLButtonElement>) => {
      event.preventDefault();
      const emailId = event.dataTransfer.getData("text/email-id");
      const sourceFolderId = event.dataTransfer.getData("text/source-folder-id");
      if (emailId && sourceFolderId) {
        onMoveEmail(emailId, sourceFolderId, folderId);
      }
    },
  });

  return { getDragBind, getDropBind };
}


