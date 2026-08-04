import { cookies } from "next/headers";
import {
  ACCESS_TOKEN_MAX_AGE_SEC,
  AUTH_COOKIE,
  REFRESH_TOKEN_MAX_AGE_SEC,
} from "./config";

const secure = process.env.NODE_ENV === "production";

export async function setAuthCookies(tokens: {
  accessToken: string;
  refreshToken: string;
}) {
  const cookieStore = await cookies();

  cookieStore.set(AUTH_COOKIE.ACCESS, tokens.accessToken, {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: ACCESS_TOKEN_MAX_AGE_SEC,
  });

  cookieStore.set(AUTH_COOKIE.REFRESH, tokens.refreshToken, {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: REFRESH_TOKEN_MAX_AGE_SEC,
  });
}

export async function clearAuthCookies() {
  const cookieStore = await cookies();
  cookieStore.delete(AUTH_COOKIE.ACCESS);
  cookieStore.delete(AUTH_COOKIE.REFRESH);
}

export async function getAccessTokenFromCookies(): Promise<string | undefined> {
  const cookieStore = await cookies();
  return cookieStore.get(AUTH_COOKIE.ACCESS)?.value;
}

export async function getRefreshTokenFromCookies(): Promise<string | undefined> {
  const cookieStore = await cookies();
  return cookieStore.get(AUTH_COOKIE.REFRESH)?.value;
}

export function getBearerToken(request: Request): string | undefined {
  const header = request.headers.get("authorization");

  if (!header?.startsWith("Bearer ")) {
    return undefined;
  }

  return header.slice("Bearer ".length).trim() || undefined;
}
