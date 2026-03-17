import { clearToken, getToken } from "./token";

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "/api";

function normalizePath(path: string) {
  return path.startsWith("/") ? path : `/${path}`;
}

export function resolveApiUrl(path: string) {
  return new URL(`${API_BASE_URL}${normalizePath(path)}`, window.location.origin).toString();
}

async function parseError(response: Response): Promise<string> {
  try {
    const data = (await response.json()) as { message?: string | string[] };
    if (Array.isArray(data.message)) {
      return data.message.join(", ");
    }

    if (typeof data.message === "string") {
      return data.message;
    }
  } catch {
    // Ignore JSON parse errors and fall back to status text.
  }

  return response.statusText || "Request failed";
}

function buildHeaders(init: RequestInit, requireAuth: boolean) {
  const headers = new Headers(init.headers);

  if (init.body && !headers.has("Content-Type") && !(init.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  if (!requireAuth) {
    return headers;
  }

  const token = getToken();
  if (!token) {
    throw new Error("Not authenticated");
  }

  headers.set("Authorization", `Bearer ${token}`);
  return headers;
}

export async function apiRequest<T>(
  path: string,
  init: RequestInit = {},
  requireAuth = true,
): Promise<T> {
  const response = await fetch(resolveApiUrl(path), {
    ...init,
    headers: buildHeaders(init, requireAuth),
  });

  if (!response.ok) {
    if (response.status === 401) {
      clearToken();
    }

    throw new Error(await parseError(response));
  }

  if (response.status === 204) {
    return null as T;
  }

  return (await response.json()) as T;
}
