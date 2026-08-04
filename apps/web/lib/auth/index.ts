import { getAuthServiceUrl } from "./config";
import {
  clearAuthCookies,
  getAccessTokenFromCookies,
  getBearerToken,
  getRefreshTokenFromCookies,
  setAuthCookies,
} from "./cookies";
import {
  AuthError,
  getUserByAccessToken,
  loginUser,
  logoutUser,
  refreshSession,
  registerUser,
  resolveAccessToken,
} from "./local-service";
import {
  remoteLogin,
  remoteLogout,
  remoteMe,
  remoteRefresh,
  remoteRegister,
} from "./remote-service";
import type { AuthResult, ApiUser } from "./types";

export { AuthError };
export type { AuthResult, ApiUser };

function useRemoteAuth(): boolean {
  return Boolean(getAuthServiceUrl());
}

export async function authenticateRegister(input: {
  name: string;
  email: string;
  password: string;
}): Promise<AuthResult> {
  const result = useRemoteAuth()
    ? await remoteRegister(input)
    : await registerUser(input);

  await setAuthCookies(result.tokens);
  return result;
}

export async function authenticateLogin(input: {
  email: string;
  password: string;
}): Promise<AuthResult> {
  const result = useRemoteAuth()
    ? await remoteLogin(input)
    : await loginUser(input);

  await setAuthCookies(result.tokens);
  return result;
}

export async function authenticateRefresh(
  refreshToken: string,
): Promise<AuthResult> {
  const result = useRemoteAuth()
    ? await remoteRefresh(refreshToken)
    : await refreshSession(refreshToken);

  await setAuthCookies(result.tokens);
  return result;
}

export async function authenticateLogout(refreshToken?: string) {
  if (refreshToken) {
    if (useRemoteAuth()) {
      await remoteLogout(refreshToken);
    } else {
      await logoutUser(refreshToken);
    }
  }

  await clearAuthCookies();
}

export async function getAuthenticatedUser(
  request: Request,
): Promise<ApiUser | null> {
  if (useRemoteAuth()) {
    const bearer = getBearerToken(request);
    const cookieToken = await getAccessTokenFromCookies();
    const token = bearer ?? cookieToken;

    if (!token) {
      return null;
    }

    return remoteMe(token);
  }

  return resolveAccessToken(request);
}

export async function tryRefreshFromRequest(
  request: Request,
): Promise<AuthResult | null> {
  const body = await request
    .clone()
    .json()
    .catch(() => null);

  const refreshToken =
    (body?.refreshToken as string | undefined) ??
    (await getRefreshTokenFromCookies());

  if (!refreshToken) {
    return null;
  }

  try {
    return await authenticateRefresh(refreshToken);
  } catch {
    await clearAuthCookies();
    return null;
  }
}

export { getUserByAccessToken } from "./local-service";
export { verifyAccessToken } from "./tokens";
