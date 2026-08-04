import { NextResponse } from "next/server";
import { registry } from "@/lib/openapi-registry";
import {
  AuthError,
  authenticateRefresh,
} from "@/lib/auth-utils";
import {
  AuthResponseSchema,
  RefreshRequestSchema,
  toAuthResponse,
} from "@/lib/auth/schemas";
import { getRefreshTokenFromCookies } from "@/lib/auth/cookies";

registry.registerPath({
  method: "post",
  path: "/api/auth/refresh",
  summary: "Refresh access token using a refresh token",
  request: {
    body: {
      content: {
        "application/json": {
          schema: RefreshRequestSchema,
        },
      },
    },
  },
  responses: {
    200: {
      description: "Tokens refreshed successfully",
      content: {
        "application/json": {
          schema: AuthResponseSchema,
        },
      },
    },
    401: { description: "Invalid or expired refresh token" },
  },
});

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const parsed = RefreshRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: "Bad Request" }, { status: 400 });
    }

    const refreshToken =
      parsed.data.refreshToken ?? (await getRefreshTokenFromCookies());

    if (!refreshToken) {
      return NextResponse.json(
        { error: "Refresh token required" },
        { status: 401 },
      );
    }

    const result = await authenticateRefresh(refreshToken);

    return NextResponse.json(toAuthResponse(result));
  } catch (error) {
    if (error instanceof AuthError && error.code === "INVALID_REFRESH") {
      return NextResponse.json(
        { error: "Invalid refresh token" },
        { status: 401 },
      );
    }

    console.error("Refresh error:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
