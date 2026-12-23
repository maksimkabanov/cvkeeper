import 'dotenv/config';

import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { startErrorReports } from '@repo/error-reporting';
import { AppModule } from './app.module';
import { configureApp } from './configure-app';

async function bootstrap() {
  startErrorReports('auth');
  const app = configureApp(
    await NestFactory.create<NestExpressApplication>(AppModule),
  );
  // On SIGTERM (a deploy stopping the old container) finish open requests and close the database pool.
  app.enableShutdownHooks();

  await app.listen(3001);
}
void bootstrap();
