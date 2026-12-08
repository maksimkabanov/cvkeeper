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
  // Создаем приложение в режиме standalone (без запуска HTTP-сервера)
  const app = await NestFactory.create(AppModule, { logger: false });

  const config = new DocumentBuilder()
    .setTitle('CVKeeper API')
    .setVersion('1.0')
    .build();

  const document = SwaggerModule.createDocument(app, config);

  // Путь, куда сохранить схему (например, в packages/api-client/schemas)
  const outputPath = path.resolve(
    process.cwd(),
    '../../packages/api-client/swagger-api.json',
  );

  await fs.writeFile(outputPath, JSON.stringify(document, null, 2));
  console.log(`✅ Swagger Schema generated: ${outputPath}`);

  await app.close();
}

generateSwagger().catch((error: unknown) => {
  console.error('❌ Failed to generate Swagger schema:', error);
  process.exit(1);
});
