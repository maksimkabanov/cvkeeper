import { NextResponse } from "next/server";
import { z } from "zod";
import { registry } from "@/lib/openapi-registry";
import { authenticateLogout } from "@/lib/auth-utils";
import { LogoutRequestSchema } from "@/lib/auth/schemas";
import { getRefreshTokenFromCookies } from "@/lib/auth/cookies";

export const LogoutResponseSchema = registry.register(
  "LogoutResponse",
  z.object({
    success: z.boolean(),
  }),
);

registry.registerPath({
  method: "post",
  path: "/api/auth/logout",
  summary: "Revoke refresh token and clear session cookies",
  request: {
    body: {
      content: {
        "application/json": {
          schema: LogoutRequestSchema,
        },
      },
    },
  },
  responses: {
    200: {
      description: "Logged out successfully",
      content: {
        "application/json": {
          schema: LogoutResponseSchema,
        },
      },
    },
  },
});

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const parsed = LogoutRequestSchema.safeParse(body);

    const refreshToken =
      (parsed.success ? parsed.data.refreshToken : undefined) ??
      (await getRefreshTokenFromCookies());

    await authenticateLogout(refreshToken);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Logout error:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
