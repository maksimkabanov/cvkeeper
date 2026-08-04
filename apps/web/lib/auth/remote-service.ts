import { getAuthServiceUrl } from "./config";
import type { AuthResult, ApiUser } from "./types";

type RemoteAuthResponse = {
  success?: boolean;
  user: ApiUser;
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  tokenType?: "Bearer";
  error?: string;
};

async function remoteRequest<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  const baseUrl = getAuthServiceUrl();

  if (!baseUrl) {
    throw new Error("AUTH_SERVICE_URL is not configured");
  }

  const response = await fetch(`${baseUrl.replace(/\/$/, "")}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });

  const body = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(body.error ?? "Auth service request failed");
    (error as Error & { status: number }).status = response.status;
    throw error;
  }

  return body as T;
}

function mapRemoteResult(body: RemoteAuthResponse): AuthResult {
  return {
    user: body.user,
    tokens: {
      accessToken: body.accessToken,
      refreshToken: body.refreshToken,
      expiresIn: body.expiresIn,
      tokenType: body.tokenType ?? "Bearer",
    },
  };
}

export async function remoteRegister(input: {
  name: string;
  email: string;
  password: string;
}): Promise<AuthResult> {
  const body = await remoteRequest<RemoteAuthResponse>("/auth/register", {
    method: "POST",
    body: JSON.stringify(input),
  });

  return mapRemoteResult(body);
}

export async function remoteLogin(input: {
  email: string;
  password: string;
}): Promise<AuthResult> {
  const body = await remoteRequest<RemoteAuthResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify(input),
  });

  return mapRemoteResult(body);
}

export async function remoteRefresh(refreshToken: string): Promise<AuthResult> {
  const body = await remoteRequest<RemoteAuthResponse>("/auth/refresh", {
    method: "POST",
    body: JSON.stringify({ refreshToken }),
  });

  return mapRemoteResult(body);
}

export async function remoteLogout(refreshToken: string): Promise<void> {
  await remoteRequest("/auth/logout", {
    method: "POST",
    body: JSON.stringify({ refreshToken }),
  });
}

export async function remoteMe(accessToken: string): Promise<ApiUser | null> {
  try {
    const body = await remoteRequest<{ user: ApiUser | null }>("/auth/me", {
      method: "GET",
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    return body.user;
  } catch {
    return null;
  }
}
