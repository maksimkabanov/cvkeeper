import { NextResponse } from "next/server";
import { z } from "zod";
import { registry, ApiUserSchema } from "@/lib/openapi-registry";
import { getAuthenticatedUser, tryRefreshFromRequest } from "@/lib/auth-utils";

export const UserProfileSchema = z.object({
  authenticated: z.boolean(),
  user: ApiUserSchema.nullable(),
});

registry.registerPath({
  method: "get",
  path: "/api/auth/me",
  summary: "Get current authenticated user session",
  security: [{ bearerAuth: [] }],
  responses: {
    200: {
      description: "Session data retrieved",
      content: {
        "application/json": {
          schema: registry.register("UserProfileResponse", UserProfileSchema),
        },
      },
    },
    401: { description: "Unauthorized or session expired" },
  },
});

export async function GET(request: Request) {
  try {
    let user = await getAuthenticatedUser(request);

    if (!user) {
      const refreshed = await tryRefreshFromRequest(request);
      user = refreshed?.user ?? null;
    }

    return NextResponse.json({
      authenticated: Boolean(user),
      user,
    });
  } catch (error) {
    console.error("Get session error:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
