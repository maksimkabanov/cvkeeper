export const AUTH_COOKIE = {
  ACCESS: "access_token",
  REFRESH: "refresh_token",
} as const;

export const ACCESS_TOKEN_TTL = process.env.ACCESS_TOKEN_TTL ?? "15m";
export const REFRESH_TOKEN_TTL_DAYS = Number(
  process.env.REFRESH_TOKEN_TTL_DAYS ?? "7",
);

export const ACCESS_TOKEN_MAX_AGE_SEC = 15 * 60;
export const REFRESH_TOKEN_MAX_AGE_SEC = REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60;

export function getJwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;

  if (!secret || secret.length < 32) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("JWT_SECRET must be set to at least 32 characters");
    }

    return new TextEncoder().encode(
      "fallback_secret_for_development_32_chars",
    );
  }

  return new TextEncoder().encode(secret);
}

export function getAuthServiceUrl(): string | undefined {
  const url = process.env.AUTH_SERVICE_URL?.trim();
  return url || undefined;
}
