import { NestFactory } from '@nestjs/core';
import { generateKeyPairSync } from 'crypto';
import * as fs from 'fs/promises';
import * as path from 'path';
import { AppModule } from './app.module';
import { createSwaggerDocument } from './swagger';

// Swagger generation builds the module graph but never verifies tokens, so it
// must not depend on real keys: use a throwaway key that lives only here.
const throwawayKeys = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});
process.env.JWT_PUBLIC_KEY ||= throwawayKeys.publicKey;

async function generateSwagger() {
  const app = await NestFactory.create(AppModule, { logger: false });
  const outputPath = path.resolve(
    process.cwd(),
    '../../packages/api-client/swagger-renderer.json',
  );
  await fs.writeFile(
    outputPath,
    JSON.stringify(createSwaggerDocument(app), null, 2),
  );
  console.log(`✅ Swagger Schema generated: ${outputPath}`);
  await app.close();
}

generateSwagger().catch((error: unknown) => {
  console.error('❌ Failed to generate Swagger schema:', error);
  process.exit(1);
});
