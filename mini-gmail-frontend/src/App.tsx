import { useEffect, useMemo, useState } from "react";
import { Login } from "./auth/Login";
import { Register } from "./auth/Register";
import { authApi, clearToken, emailApi, folderApi, userApi, type Email, type Folder, type FolderId, type User } from "./api";
import { AppLayout } from "./layout/AppLayout";
import { FolderList } from "./folders/FolderList";
import { EmailList } from "./emails/EmailList";
import { EmailDetail } from "./emails/EmailDetail";
import { ComposeEmail } from "./emails/ComposeEmail";
import { useEmailDragDrop } from "./dnd/useEmailDragDrop";
import "./styles.css";

type Toast = {
  id: number;
  kind: "success" | "error";
  message: string;
};

export default function App() {
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [user, setUser] = useState<User | null>(() => authApi.getCurrentUser());
  const [folders, setFolders] = useState<Folder[]>([]);
  const [activeFolderId, setActiveFolderId] = useState<FolderId>("");
  const [emails, setEmails] = useState<Email[]>([]);
  const [selectedEmailId, setSelectedEmailId] = useState<string | null>(null);
  const [isComposing, setIsComposing] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);

  const selectedEmail = useMemo(
    () => emails.find((email) => email.id === selectedEmailId) ?? null,
    [emails, selectedEmailId],
  );
  const activeFolder = useMemo(
    () => folders.find((folder) => folder.id === activeFolderId) ?? null,
    [folders, activeFolderId],
  );
  const unreadCount = useMemo(() => emails.filter((email) => !email.read).length, [emails]);
  const isPrimaryFolderView = useMemo(
    () => ["inbox", "sent"].includes(activeFolder?.name.toLowerCase() ?? ""),
    [activeFolder],
  );

  const showToast = (message: string, kind: Toast["kind"]) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id, kind, message }]);

    setTimeout(() => {
      setToasts((prev) => prev.filter((toast) => toast.id !== id));
    }, 3000);
  };

  const withBusy = async <T,>(action: () => Promise<T>) => {
    setIsBusy(true);
    try {
      return await action();
    } finally {
      setIsBusy(false);
    }
  };

  const refreshFolders = async () => {
    const data = await withBusy(() => folderApi.getFolders());
    setFolders(data);
    return data;
  };

  const refreshEmails = async (folderId: FolderId) => {
    if (!folderId) {
      setEmails([]);
      setSelectedEmailId(null);
      return;
    }

    const data = await withBusy(() => emailApi.getEmails(folderId));
    setEmails(data);
    setSelectedEmailId((prev) => (data.some((mail) => mail.id === prev) ? prev : data[0]?.id ?? null));
  };

  useEffect(() => {
    if (!user) {
      return;
    }

    const run = async () => {
      try {
        const folderData = await refreshFolders();

        const preferredFolder =
          folderData.find((folder) => folder.name.toLowerCase() === "inbox") ?? folderData[0];

        setActiveFolderId((prev) =>
          prev && folderData.some((folder) => folder.id === prev) ? prev : (preferredFolder?.id ?? ""),
        );
      } catch {
        showToast("Session expired. Please login again.", "error");
        authApi.logout();
        setUser(null);
      }
    };

    run();
  }, [user]);

  useEffect(() => {
    if (!user || !activeFolderId) {
      return;
    }

    const run = async () => {
      try {
        await refreshEmails(activeFolderId);
      } catch {
        showToast("Failed to load emails.", "error");
        authApi.logout();
        setUser(null);
      }
    };

    run();
  }, [user, activeFolderId]);

  const handleSelectEmail = async (id: string) => {
    setSelectedEmailId(id);
    await withBusy(() => emailApi.markAsRead(id));
    await refreshEmails(activeFolderId);
    await refreshFolders();
  };

  const handleMoveEmail = async (emailId: string, sourceFolderId: FolderId, targetFolder: FolderId) => {
    try {
      await withBusy(() => emailApi.moveEmail(emailId, sourceFolderId, targetFolder));
      await refreshFolders();
      await refreshEmails(activeFolderId);
      showToast("Email moved.", "success");
    } catch (e) {
      showToast(e instanceof Error ? e.message : "Move email failed", "error");
    }
  };

  const handleRemoveFromFolder = async () => {
    if (!selectedEmailId || !activeFolderId || isPrimaryFolderView) {
      return;
    }

    try {
      await withBusy(() => emailApi.removeFromFolder(selectedEmailId, activeFolderId));
      await refreshFolders();
      await refreshEmails(activeFolderId);
      showToast("Email removed from folder.", "success");
    } catch (e) {
      showToast(e instanceof Error ? e.message : "Remove email failed", "error");
    }
  };

  const handleSendEmail = async (payload: { to: string; subject: string; body: string }) => {
    await withBusy(async () => {
      await emailApi.sendEmail(payload);
      const folderData = await refreshFolders();
      const sentFolder = folderData.find((folder) => folder.name.toLowerCase() === "sent");
      const nextFolderId = sentFolder?.id ?? activeFolderId;

      if (nextFolderId !== activeFolderId) {
        setActiveFolderId(nextFolderId);
      }

      await refreshEmails(nextFolderId);
      setIsComposing(false);
      showToast("Email sent.", "success");
    });
  };

  const handleSearchRecipients = async (query: string) => {
    try {
      return await userApi.searchRecipients(query);
    } catch {
      return [];
    }
  };

  const handleCreateFolder = async (name: string) => {
    try {
      const normalizedName = name.trim();
      await withBusy(() => folderApi.createFolder({ name: normalizedName }));
      const data = await refreshFolders();
      const created = data.find((folder) => folder.name.toLowerCase() === normalizedName.toLowerCase());
      if (created) {
        setActiveFolderId(created.id);
      }
      showToast("Folder created.", "success");
    } catch (e) {
      showToast(e instanceof Error ? e.message : "Create folder failed", "error");
      throw e;
    }
  };

  const handleRenameFolder = async (folderId: FolderId, name: string) => {
    try {
      await withBusy(() => folderApi.updateFolder(folderId, { name }));
      await refreshFolders();
      showToast("Folder updated.", "success");
    } catch (e) {
      showToast(e instanceof Error ? e.message : "Rename folder failed", "error");
      throw e;
    }
  };

  const handleDeleteFolder = async (folderId: FolderId) => {
    try {
      await withBusy(() => folderApi.deleteFolder(folderId));
      const data = await refreshFolders();
      if (activeFolderId === folderId) {
        const fallbackFolder =
          data.find((folder) => folder.name.toLowerCase() === "inbox") ?? data[0] ?? null;
        setActiveFolderId(fallbackFolder?.id ?? "");
      }
      showToast("Folder deleted.", "success");
    } catch (e) {
      showToast(e instanceof Error ? e.message : "Delete folder failed", "error");
    }
  };

  const { getDragBind, getDropBind } = useEmailDragDrop({ onMoveEmail: handleMoveEmail });

  useEffect(() => {
    const url = new URL(window.location.href);
    const token = url.searchParams.get("token");
    const authError = url.searchParams.get("authError");

    if (!token && !authError) {
      return;
    }

    url.searchParams.delete("token");
    url.searchParams.delete("provider");
    url.searchParams.delete("authError");
    window.history.replaceState({}, document.title, url.pathname + url.search + url.hash);

    if (authError) {
      clearToken();
      showToast("Google login failed.", "error");
      return;
    }

    try {
      const response = authApi.completeExternalLogin(token!);
      setUser(response.user);
      showToast("Signed in with Google.", "success");
    } catch {
      clearToken();
      showToast("Invalid Google login response.", "error");
    }
  }, []);

  const handleGoogleLogin = () => {
    window.location.assign(authApi.getGoogleAuthUrl());
  };

  if (!user) {
    return (
      <div className="auth-page">
        {authMode === "login" ? (
          <Login
            onSuccess={setUser}
            onSwitchRegister={() => setAuthMode("register")}
            onGoogleLogin={handleGoogleLogin}
          />
        ) : (
          <Register
            onSuccess={setUser}
            onSwitchLogin={() => setAuthMode("login")}
            onGoogleLogin={handleGoogleLogin}
          />
        )}
      </div>
    );
  }

  return (
    <>
      <AppLayout
        header={
          <div className="header-row">
            <div className="brand-block">
              <p className="eyebrow">Workspace Mail</p>
              <h1>Mini Gmail</h1>
            </div>
            <div className="header-actions">
              {isBusy && <span className="busy-pill">Loading...</span>}
              <button className="button button-primary" onClick={() => setIsComposing(true)}>
                Compose
              </button>
              <div className="user-chip">
                <span className="user-chip__label">Signed in</span>
                <strong>{user.name}</strong>
              </div>
              <button
                className="button button-secondary"
                onClick={() => {
                  authApi.logout();
                  setUser(null);
                  setFolders([]);
                  setEmails([]);
                  setSelectedEmailId(null);
                  setActiveFolderId("");
                  setIsComposing(false);
                }}
              >
                Logout
              </button>
            </div>
          </div>
        }
        left={
          <div className="panel-stack">
            <div className="panel-heading">
              <p className="eyebrow">Navigation</p>
              <h2>Folders</h2>
              <p className="panel-copy">Drag any message into a folder to reorganize your mailbox.</p>
            </div>
            <FolderList
              folders={folders}
              activeFolderId={activeFolderId}
              onSelectFolder={setActiveFolderId}
              onCreateFolder={handleCreateFolder}
              onRenameFolder={handleRenameFolder}
              onDeleteFolder={handleDeleteFolder}
              getDropBind={getDropBind}
            />
          </div>
        }
        center={
          <div className="panel-stack">
            <div className="panel-heading">
              <div className="panel-heading__row">
                <div>
                  <p className="eyebrow">Mailbox</p>
                  <h2>{activeFolder?.name ?? "Emails"}</h2>
                </div>
                <div className="metric-chip">
                  <strong>{emails.length}</strong>
                  <span>{emails.length === 1 ? "message" : "messages"}</span>
                </div>
              </div>
              <p className="panel-copy">
                {unreadCount > 0
                  ? `${unreadCount} unread waiting for review.`
                  : "Everything in this view is up to date."}
              </p>
            </div>
            <EmailList
              emails={emails}
              selectedEmailId={selectedEmailId}
              onSelectEmail={handleSelectEmail}
              getDragBind={getDragBind}
              activeFolderId={activeFolderId}
            />
          </div>
        }
        right={
          <div className="panel-stack">
            <div className="panel-heading">
              <p className="eyebrow">{isComposing ? "Composer" : "Reading Pane"}</p>
              <h2>{isComposing ? "New message" : selectedEmail?.subject ?? "Email details"}</h2>
              <p className="panel-copy">
                {isComposing
                  ? "Draft and send a message without leaving the current workspace."
                  : "Open a message to inspect sender, recipients, and content in one place."}
              </p>
            </div>
            {isComposing ? (
              <ComposeEmail
                onSend={handleSendEmail}
                onSearchRecipients={handleSearchRecipients}
                onCancel={() => setIsComposing(false)}
              />
            ) : (
              <EmailDetail
                email={selectedEmail}
                canRemoveFromFolder={!isPrimaryFolderView}
                onRemoveFromFolder={handleRemoveFromFolder}
              />
            )}
          </div>
        }
      />
      <div className="toast-stack">
        {toasts.map((toast) => (
          <div key={toast.id} className={`toast ${toast.kind}`}>
            {toast.message}
          </div>
        ))}
      </div>
    </>
  );
}
