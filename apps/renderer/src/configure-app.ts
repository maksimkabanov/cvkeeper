import { ValidationPipe } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { useErrorReports } from '@repo/error-reporting';
import cookieParser from 'cookie-parser';

/**
 * Largest JSON body the renderer accepts: a resume with its photo embedded as
 * a `data:` URL. Same as the API's, and within the gateway's
 * `client_max_body_size`.
 */
export const REQUEST_BODY_LIMIT = '1mb';

/**
 * App-wide HTTP setup shared by `main.ts` and tests, so tests exercise the
 * same pipeline as production.
 */
export function configureApp(
  app: NestExpressApplication,
): NestExpressApplication {
  app.useBodyParser('json', { limit: REQUEST_BODY_LIMIT });

  // The access token comes in the `access_token` cookie set by auth.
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
