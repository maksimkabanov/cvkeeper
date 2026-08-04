import { z } from "zod";
import { registry, ApiUserSchema } from "@/lib/openapi-registry";
import type { AuthResult } from "./types";

export const AuthTokensSchema = registry.register(
  "AuthTokens",
  z.object({
    accessToken: z.string(),
    refreshToken: z.string(),
    expiresIn: z.number().int().positive(),
    tokenType: z.literal("Bearer"),
  }),
);

export const AuthResponseSchema = registry.register(
  "AuthResponse",
  z.object({
    success: z.boolean(),
    user: ApiUserSchema,
    accessToken: z.string(),
    refreshToken: z.string(),
    expiresIn: z.number().int().positive(),
    tokenType: z.literal("Bearer"),
  }),
);

export const RefreshRequestSchema = registry.register(
  "RefreshRequest",
  z.object({
    refreshToken: z.string().optional(),
  }),
);

export const LogoutRequestSchema = registry.register(
  "LogoutRequest",
  z.object({
    refreshToken: z.string().optional(),
  }),
);

export function toAuthResponse(result: AuthResult) {
  return {
    success: true as const,
    user: result.user,
    accessToken: result.tokens.accessToken,
    refreshToken: result.tokens.refreshToken,
    expiresIn: result.tokens.expiresIn,
    tokenType: result.tokens.tokenType,
  };
}
