import type { DynamicModule, INestApplication, Type } from '@nestjs/common';
import { MODULE_METADATA } from '@nestjs/common/constants';
import {
  DocumentBuilder,
  SwaggerModule,
  type OpenAPIObject,
} from '@nestjs/swagger';

import { AppModule } from './app.module';
import { AuthModule } from './auth/auth.module';

/** The module with all it imports, but those of accounts. */
function modulesOf(module: Type, found = new Set<Type>()): Set<Type> {
  if (module === AuthModule || found.has(module)) return found;
  found.add(module);
  const imports = (Reflect.getMetadata(MODULE_METADATA.IMPORTS, module) ??
    []) as (Type | DynamicModule)[];
  for (const each of imports) {
    modulesOf('module' in each ? each.module : each, found);
  }
  return found;
}

/**
 * Every route but those of accounts, which have a document of their own
 * (`auth/api-document.ts`): this one is public and the workplace downloads it,
 * so it must not tell of the admin part.
 */
export function coreApiDocument(app: INestApplication): OpenAPIObject {
  return SwaggerModule.createDocument(
    app,
    new DocumentBuilder().setTitle('CVKeeper API').setVersion('1.0').build(),
    { include: [...modulesOf(AppModule)] },
  );
}
