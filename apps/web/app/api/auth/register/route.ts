import { NextResponse } from "next/server";
import { z } from "zod";
import { registry } from "@/lib/openapi-registry";
import {
  AuthError,
  authenticateRegister,
} from "@/lib/auth-utils";
import {
  AuthResponseSchema,
  toAuthResponse,
} from "@/lib/auth/schemas";

export const RegisterRequestSchema = z.object({
  name: z.string().min(2),
  email: z.email(),
  password: z.string().min(6),
});

registry.registerPath({
  method: "post",
  path: "/api/auth/register",
  summary: "User registration",
  request: {
    body: {
      content: {
        "application/json": {
          schema: registry.register("RegisterRequest", RegisterRequestSchema),
        },
      },
    },
  },
  responses: {
    200: {
      description: "User registered successfully",
      content: {
        "application/json": {
          schema: AuthResponseSchema,
        },
      },
    },
    400: { description: "Bad request or missing/invalid fields" },
    409: { description: "Email already registered" },
  },
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = RegisterRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Bad Request", details: parsed.error.format() },
        { status: 400 },
      );
    }

    const result = await authenticateRegister(parsed.data);

    return NextResponse.json(toAuthResponse(result));
  } catch (error) {
    if (error instanceof AuthError) {
      if (error.code === "EMAIL_EXISTS") {
        return NextResponse.json({ error: error.message }, { status: 409 });
      }
    }

    console.error("Registration error:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
