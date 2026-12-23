import { ValidationPipe } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { SwaggerModule } from '@nestjs/swagger';
import { useErrorReports } from '@repo/error-reporting';
import cookieParser from 'cookie-parser';

import { publicApiDocument } from './api-document';

/**
 * Proxies whose `X-Forwarded-For` is believed: the gateway runs on the same
 * host or in a private (Docker) network. Then `req.ip`, which rate limits
 * count by, is the client's address rather than the gateway's. A client
 * cannot spoof it: the gateway appends the real address it sees.
 */
export const TRUSTED_PROXIES = 'loopback, linklocal, uniquelocal';

/**
 * App-wide HTTP setup shared by `main.ts` and tests, so tests exercise the
 * same pipeline as production.
 */
export function configureApp(
  app: NestExpressApplication,
): NestExpressApplication {
  app.set('trust proxy', TRUSTED_PROXIES);

  // The refresh strategy and logout read tokens from `req.cookies`
  app.use(cookieParser());

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  useErrorReports(app);

  // Made at the first request for it. The gateway shows it to anyone at /docs/auth/
  SwaggerModule.setup('docs', app, () => publicApiDocument(app), {
    jsonDocumentUrl: 'docs-json',
  });

  return app;
}
