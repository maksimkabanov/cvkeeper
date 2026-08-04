import bcrypt from "bcryptjs";
import { getDb } from "@/db";
import {
  ACCESS_TOKEN_MAX_AGE_SEC,
  getAuthServiceUrl,
} from "./config";
import {
  generateRefreshTokenValue,
  getRefreshTokenExpiryDate,
  hashRefreshToken,
  signAccessToken,
  verifyAccessToken,
} from "./tokens";
import type { AuthResult, AuthTokens, ApiUser } from "./types";
import { toApiUser } from "./types";

export class AuthError extends Error {
  constructor(
    message: string,
    readonly code:
      | "INVALID_CREDENTIALS"
      | "EMAIL_EXISTS"
      | "INVALID_REFRESH"
      | "USER_NOT_FOUND",
  ) {
    super(message);
    this.name = "AuthError";
  }
}

async function issueTokens(user: {
  id: string;
  email: string;
  name: string;
}): Promise<AuthTokens> {
  const accessToken = await signAccessToken({
    userId: user.id,
    email: user.email,
    name: user.name,
  });

  const refreshToken = generateRefreshTokenValue();
  const tokenHash = hashRefreshToken(refreshToken);

  await getDb().refreshToken.create({
    data: {
      tokenHash,
      userId: user.id,
      expiresAt: getRefreshTokenExpiryDate(),
    },
  });

  return {
    accessToken,
    refreshToken,
    expiresIn: ACCESS_TOKEN_MAX_AGE_SEC,
    tokenType: "Bearer",
  };
}

async function revokeRefreshToken(refreshToken: string) {
  const tokenHash = hashRefreshToken(refreshToken);

  await getDb().refreshToken.updateMany({
    where: { tokenHash, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export async function registerUser(input: {
  name: string;
  email: string;
  password: string;
}): Promise<AuthResult> {
  const email = input.email.toLowerCase().trim();

  const existing = await getDb().user.findUnique({ where: { email } });

  if (existing) {
    throw new AuthError("Email already registered", "EMAIL_EXISTS");
  }

  const passwordHash = await bcrypt.hash(input.password, 12);

  const user = await getDb().user.create({
    data: {
      name: input.name.trim(),
      email,
      passwordHash,
    },
  });

  const tokens = await issueTokens(user);

  return { user: toApiUser(user), tokens };
}

export async function loginUser(input: {
  email: string;
  password: string;
}): Promise<AuthResult> {
  const email = input.email.toLowerCase().trim();

  const user = await getDb().user.findUnique({ where: { email } });

  if (!user?.passwordHash) {
    throw new AuthError("Invalid credentials", "INVALID_CREDENTIALS");
  }

  const valid = await bcrypt.compare(input.password, user.passwordHash);

  if (!valid) {
    throw new AuthError("Invalid credentials", "INVALID_CREDENTIALS");
  }

  const tokens = await issueTokens(user);

  return { user: toApiUser(user), tokens };
}

export async function refreshSession(refreshToken: string): Promise<AuthResult> {
  const tokenHash = hashRefreshToken(refreshToken);

  const stored = await getDb().refreshToken.findUnique({
    where: { tokenHash },
    include: { user: true },
  });

  if (
    !stored ||
    stored.revokedAt ||
    stored.expiresAt.getTime() <= Date.now()
  ) {
    throw new AuthError("Invalid refresh token", "INVALID_REFRESH");
  }

  await revokeRefreshToken(refreshToken);

  const tokens = await issueTokens(stored.user);

  return { user: toApiUser(stored.user), tokens };
}

export async function logoutUser(refreshToken?: string) {
  if (refreshToken) {
    await revokeRefreshToken(refreshToken);
  }
}

export async function getUserByAccessToken(
  accessToken: string,
): Promise<ApiUser | null> {
  const payload = await verifyAccessToken(accessToken);

  if (!payload) {
    return null;
  }

  const user = await getDb().user.findUnique({ where: { id: payload.sub } });

  if (!user) {
    return null;
  }

  return toApiUser(user);
}

export async function resolveAccessToken(
  request: Request,
): Promise<ApiUser | null> {
  const bearer = request.headers.get("authorization");
  const bearerToken = bearer?.startsWith("Bearer ")
    ? bearer.slice("Bearer ".length).trim()
    : undefined;

  const { getAccessTokenFromCookies } = await import("./cookies");
  const cookieToken = await getAccessTokenFromCookies();

  const token = bearerToken || cookieToken;

  if (!token) {
    return null;
  }

  return getUserByAccessToken(token);
}

export function isRemoteAuthEnabled(): boolean {
  return Boolean(getAuthServiceUrl());
}
