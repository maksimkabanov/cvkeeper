import { createHash, randomBytes } from "crypto";
import { SignJWT, jwtVerify } from "jose";
import {
  ACCESS_TOKEN_TTL,
  getJwtSecret,
  REFRESH_TOKEN_TTL_DAYS,
} from "./config";

export type AccessTokenPayload = {
  sub: string;
  email: string;
  name: string;
  type: "access";
};

export function hashRefreshToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function generateRefreshTokenValue(): string {
  return randomBytes(48).toString("base64url");
}

export async function signAccessToken(payload: {
  userId: string;
  email: string;
  name: string;
}): Promise<string> {
  return new SignJWT({
    sub: payload.userId,
    email: payload.email,
    name: payload.name,
    type: "access",
  } satisfies AccessTokenPayload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(ACCESS_TOKEN_TTL)
    .sign(getJwtSecret());
}

export async function verifyAccessToken(
  token: string,
): Promise<AccessTokenPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());

    if (payload.type !== "access" || typeof payload.sub !== "string") {
      return null;
    }

    return {
      sub: payload.sub,
      email: String(payload.email ?? ""),
      name: String(payload.name ?? ""),
      type: "access",
    };
  } catch {
    return null;
  }
}

export function getRefreshTokenExpiryDate(): Date {
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + REFRESH_TOKEN_TTL_DAYS);
  return expiresAt;
}
