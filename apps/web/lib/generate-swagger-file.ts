import fs from "fs";
import path from "path";
import { OpenApiGeneratorV3 } from "@asteasolutions/zod-to-openapi";
import { registry } from "./openapi-registry";

import "@/app/api/auth/login/route";
import "@/app/api/auth/register/route";
import "@/app/api/auth/me/route";
import "@/app/api/auth/refresh/route";
import "@/app/api/auth/logout/route";

function buildSwagger() {
  const generator = new OpenApiGeneratorV3(registry.definitions);

  const docs = generator.generateDocument({
    openapi: "3.0.0",
    info: {
      version: "1.0.0",
      title: "ResumePDF API",
      description: "Auto-generated OpenAPI schema",
    },
    servers: [{ url: "" }],
  });

  docs.components ??= {};
  docs.components.securitySchemes = {
    bearerAuth: {
      type: "http",
      scheme: "bearer",
      bearerFormat: "JWT",
    },
  };

  const outputPath = path.join(process.cwd(), "swagger.json");

  fs.writeFileSync(outputPath, JSON.stringify(docs, null, 2), "utf8");
  console.log("✅ swagger.json successfully generated in project root!");
}

buildSwagger();
