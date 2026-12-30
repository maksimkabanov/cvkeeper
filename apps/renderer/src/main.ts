import 'dotenv/config';

import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { startErrorReports } from '@repo/error-reporting';
import { AppModule } from './app.module';
import { configureApp } from './configure-app';
import { PrintBrowser } from './print/print-browser';
import { setupSwagger } from './swagger';

async function bootstrap() {
  startErrorReports('renderer');
  const app = configureApp(
    await NestFactory.create<NestExpressApplication>(AppModule),
  );
  setupSwagger(app);
  // Closes the print browser when the process is stopped.
  app.enableShutdownHooks();

  const port = process.env.PORT ?? 3004;
  await app.listen(port);
  console.log(`Renderer running on http://localhost:${port}/docs`);
  // Not awaited: previews need no Chromium
  void app.get(PrintBrowser).warmUp();
}
void bootstrap();
