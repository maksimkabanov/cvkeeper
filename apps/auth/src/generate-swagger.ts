import 'reflect-metadata'; // 👈 ВАЖНО: Должен быть первым импортом!

import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import * as fs from 'fs/promises';
import * as path from 'path';
import { AppModule } from './app.module';

// Swagger generation builds the module graph but never signs or verifies
// tokens, so it must not depend on real secrets being configured.
process.env.JWT_SECRET ||= 'swagger-generation-only';
process.env.JWT_REFRESH_SECRET ||= 'swagger-generation-only';

async function generateSwagger() {
  console.log('⏳ Starting Swagger generation for Auth service...');

  try {
    const app = await NestFactory.create(AppModule, {
      logger: ['error', 'warn'],
    });

    const config = new DocumentBuilder()
      .setTitle('CVKeeper Auth API')
      .setDescription('Auth Microservice API')
      .setVersion('1.0')
      .build();

    const document = SwaggerModule.createDocument(app, config);

    const outputPath = path.resolve(
      process.cwd(),
      '../../packages/api-client/swagger-auth.json',
    );

    await fs.mkdir(path.dirname(outputPath), { recursive: true });
    await fs.writeFile(outputPath, JSON.stringify(document, null, 2));

    console.log(`✅ Swagger Auth Schema generated: ${outputPath}`);

    await app.close();
    process.exit(0);
  } catch (error) {
    console.error('❌ Failed to generate Swagger schema:', error);
    process.exit(1);
  }
}

void generateSwagger();
