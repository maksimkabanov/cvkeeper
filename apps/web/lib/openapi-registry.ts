import {
  OpenAPIRegistry,
  extendZodWithOpenApi,
} from "@asteasolutions/zod-to-openapi";
import { z } from "zod";
import { UserSchema } from "@/lib/types-zod";

extendZodWithOpenApi(z);

export const registry = new OpenAPIRegistry();

export const ApiUserSchema = registry.register(
  "ApiUser",
  UserSchema.omit({ passwordHash: true }),
);
