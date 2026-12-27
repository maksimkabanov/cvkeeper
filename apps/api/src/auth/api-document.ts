import type { INestApplication } from '@nestjs/common';
import {
  DocumentBuilder,
  SwaggerModule,
  type OpenAPIObject,
} from '@nestjs/swagger';

import { AuthModule } from './auth.module';

const ADMIN_TAG = 'admin';
/** A document of its own: some of its schemas have the names of others of the api. */
const ONLY_AUTH = { include: [AuthModule] };
const SCHEMA_REF = '#/components/schemas/';

/** Every route with the admin ones, to generate the API client from. */
export function fullApiDocument(app: INestApplication): OpenAPIObject {
  return SwaggerModule.createDocument(
    app,
    new DocumentBuilder()
      .setTitle('CVKeeper Auth API')
      .setDescription('Auth Microservice API')
      .setVersion('1.0')
      .build(),
    ONLY_AUTH,
  );
}

/** What anyone can read at `/docs/auth/` of the site: nothing in it tells of the admin part. */
export function publicApiDocument(app: INestApplication): OpenAPIObject {
  const document = SwaggerModule.createDocument(
    app,
    new DocumentBuilder()
      .setTitle('Auth Service API')
      .setVersion('1.0')
      .addBearerAuth()
      .build(),
    ONLY_AUTH,
  );

  for (const [path, item] of Object.entries(document.paths)) {
    const operations = [item.get, item.post, item.put, item.patch, item.delete];
    if (operations.some((operation) => operation?.tags?.includes(ADMIN_TAG))) {
      delete document.paths[path];
    }
  }

  const schemas = document.components?.schemas ?? {};
  const account = schemas.CurrentAccountDto;
  if (account && 'properties' in account) delete account.properties?.admin;

  const used = schemasOf(document.paths, schemas);
  for (const name of Object.keys(schemas)) {
    if (!used.has(name)) delete schemas[name];
  }
  return document;
}

/** Names of the schemas `value` refers to, directly or through other schemas. */
function schemasOf(
  value: unknown,
  schemas: Record<string, unknown>,
  found = new Set<string>(),
): Set<string> {
  if (typeof value === 'string' && value.startsWith(SCHEMA_REF)) {
    const name = value.slice(SCHEMA_REF.length);
    if (!found.has(name)) {
      found.add(name);
      schemasOf(schemas[name], schemas, found);
    }
  } else if (typeof value === 'object' && value !== null) {
    for (const child of Object.values(value)) schemasOf(child, schemas, found);
  }
  return found;
}
