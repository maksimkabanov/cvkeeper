import 'dotenv/config';

import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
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

  const config = new DocumentBuilder()
    .setTitle('Auth Service API')
    .setVersion('1.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config);

  // Served at http://localhost:3001/docs-json
  SwaggerModule.setup('docs', app, document, {
    jsonDocumentUrl: 'docs-json',
  });

  await app.listen(3001);
}
void bootstrap();
