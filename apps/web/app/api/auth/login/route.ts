import { NextResponse } from "next/server";
import { z } from "zod";
import { registry } from "@/lib/openapi-registry";
import {
  AuthError,
  authenticateLogin,
} from "@/lib/auth-utils";
import {
  AuthResponseSchema,
  toAuthResponse,
} from "@/lib/auth/schemas";

export const LoginRequestSchema = z.object({
  email: z.email(),
  password: z.string().min(6),
});

registry.registerPath({
  method: "post",
  path: "/api/auth/login",
  summary: "User authentication",
  request: {
    body: {
      content: {
        "application/json": {
          schema: registry.register("LoginRequest", LoginRequestSchema),
        },
      },
    },
  },
  responses: {
    200: {
      description: "Successfully authenticated",
      content: {
        "application/json": {
          schema: AuthResponseSchema,
        },
      },
    },
    401: { description: "Invalid credentials" },
  },
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = LoginRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: "Bad Request" }, { status: 400 });
    }

    const result = await authenticateLogin(parsed.data);

    return NextResponse.json(toAuthResponse(result));
  } catch (error) {
    if (error instanceof AuthError && error.code === "INVALID_CREDENTIALS") {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
    }

    console.error("Login error:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
