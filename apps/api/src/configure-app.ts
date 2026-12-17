import { ValidationPipe } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { useErrorReports } from '@repo/error-reporting';
import cookieParser from 'cookie-parser';
import { rewriteLegacyOrgPaths } from './users/legacy-orgs.controller';

/**
 * Largest JSON body the API accepts. A resume may embed its photo as a
 * base64 `data:` URL, which does not fit Express's default 100 KB. Keep it
 * within the gateway's `client_max_body_size`.
 */
export const REQUEST_BODY_LIMIT = '1mb';

/**
 * App-wide HTTP setup shared by `main.ts` and tests, so tests exercise the
 * same pipeline as production.
 */
export function configureApp(
  app: NestExpressApplication,
): NestExpressApplication {
  app.use(rewriteLegacyOrgPaths);
  app.useBodyParser('json', { limit: REQUEST_BODY_LIMIT });

  // The auth service sets the access token as an `access_token` cookie;
  // the JWT strategy reads it from `req.cookies`.
  app.use(cookieParser());

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  useErrorReports(app);

  return app;
}
