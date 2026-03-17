import { apiRequest, resolveApiUrl } from "./http";
import { clearToken, getToken, setToken } from "./token";

export type User = {
  id: string;
  email: string;
  name: string;
};

type AuthResponse = {
  user: User;
  token: string;
};

type JwtPayload = {
  sub: string;
  email: string;
};

type LoginBackendResponse = {
  accessToken: string;
};

const PROFILE_KEY = "mini-mail-profile-name";

function readStoredJson<T>(key: string, fallback: T): T {
  const raw = localStorage.getItem(key);
  return raw ? (JSON.parse(raw) as T) : fallback;
}

function writeStoredJson(key: string, value: unknown) {
  localStorage.setItem(key, JSON.stringify(value));
}

function readProfiles(): Record<string, string> {
  return readStoredJson<Record<string, string>>(PROFILE_KEY, {});
}

function writeProfiles(profiles: Record<string, string>) {
  writeStoredJson(PROFILE_KEY, profiles);
}

function saveProfileName(email: string, name: string) {
  const profiles = readProfiles();
  profiles[email.toLowerCase()] = name.trim();
  writeProfiles(profiles);
}

function displayName(email: string) {
  const profiles = readProfiles();
  const fromProfile = profiles[email.toLowerCase()];
  if (fromProfile) {
    return fromProfile;
  }

  const localPart = email.split("@")[0];
  return localPart || email;
}

function decodeJwtPayload(token: string): JwtPayload | null {
  try {
    const parts = token.split(".");
    if (parts.length < 2) {
      return null;
    }

    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
    const json = atob(padded);
    const payload = JSON.parse(json) as JwtPayload;

    if (!payload.sub || !payload.email) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}

function userFromToken(token: string): User | null {
  const payload = decodeJwtPayload(token);
  if (!payload) {
    return null;
  }

  return {
    id: payload.sub,
    email: payload.email,
    name: displayName(payload.email),
  };
}

function persistAuthenticatedUser(token: string): AuthResponse {
  setToken(token);
  const user = userFromToken(token);
  if (!user) {
    clearToken();
    throw new Error("Invalid login token");
  }

  return {
    user,
    token,
  };
}

export const authApi = {
  async register(name: string, email: string, password: string): Promise<AuthResponse> {
    await apiRequest<{ id: string; email: string }>(
      "/auth/register",
      {
        method: "POST",
        body: JSON.stringify({ email, password }),
      },
      false,
    );

    if (name.trim()) {
      saveProfileName(email, name);
    }

    return this.login(email, password);
  },

  async login(email: string, password: string): Promise<AuthResponse> {
    const response = await apiRequest<LoginBackendResponse>(
      "/auth/login",
      {
        method: "POST",
        body: JSON.stringify({ email, password }),
      },
      false,
    );

    return persistAuthenticatedUser(response.accessToken);
  },

  completeExternalLogin(token: string): AuthResponse {
    return persistAuthenticatedUser(token);
  },

  getGoogleAuthUrl() {
    return resolveApiUrl("/auth/google");
  },

  getCurrentUser(): User | null {
    const token = getToken();
    if (!token) {
      return null;
    }

    const user = userFromToken(token);
    if (!user) {
      clearToken();
      return null;
    }

    return user;
  },

  logout() {
    clearToken();
  },
};
