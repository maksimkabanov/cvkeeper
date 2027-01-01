import 'dotenv/config';

import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { SwaggerModule } from '@nestjs/swagger';
import { startErrorReports } from '@repo/error-reporting';
import { AppModule } from './app.module';
import { publicApiDocument } from './auth';
import { configureApp } from './configure-app';
import { coreApiDocument } from './core-document';
import { DiskSpaceWatch } from './health/disk-space';
import { PrintWorker } from './prints/print-worker';
import { SharedPrintWorker } from './resume-links/shared-print-worker';
import { ParseWorker } from './resume-import/parse-worker';
import { LetterWorker } from './tailoring/letter-worker';
import { PickWorker } from './tailoring/pick-worker';
import { TailorWorker } from './tailoring/tailor-worker';
import { WordingWorker } from './tailoring/wording-worker';

async function bootstrap() {
  startErrorReports('api');
  const app = configureApp(
    await NestFactory.create<NestExpressApplication>(AppModule),
  );
  // On SIGTERM (a deploy stopping the old container) finish open requests and close the database pool.
  app.enableShutdownHooks();

  // Made at the first request. The gateway shows them to anyone at /docs/core/ and /docs/auth/
  SwaggerModule.setup('docs', app, () => coreApiDocument(app));
  SwaggerModule.setup('docs-auth', app, () => publicApiDocument(app));

  const port = process.env.PORT ?? 3002;
  await app.listen(port);
  app.get(ParseWorker).start();
  app.get(PrintWorker).start();
  app.get(SharedPrintWorker).start();
  app.get(TailorWorker).start();
  app.get(WordingWorker).start();
  app.get(LetterWorker).start();
  app.get(PickWorker).start();
  app.get(DiskSpaceWatch).start();
  console.log(`API running on http://localhost:${port}/docs`);
}
void bootstrap();
