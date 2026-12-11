import { INestApplication, ValidationPipe } from '@nestjs/common';
import cookieParser from 'cookie-parser';

/**
 * App-wide HTTP setup shared by `main.ts` and tests, so tests exercise the
 * same pipeline as production.
 */
export function configureApp(app: INestApplication): INestApplication {
  // The refresh strategy and logout read tokens from `req.cookies`
  app.use(cookieParser());

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  return app;
}
