import { NestFactory } from '@nestjs/core';
import { generateKeyPairSync } from 'crypto';
import * as fs from 'fs/promises';
import * as path from 'path';
import { AppModule } from './app.module';
import { fullApiDocument } from './auth/api-document';
import { coreApiDocument } from './core-document';

// Swagger generation builds the module graph but never signs or verifies
// tokens, so it must not depend on real keys being configured: use a
// throwaway key pair that lives only in this process.
const throwawayKeys = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});
process.env.JWT_PUBLIC_KEY ||= throwawayKeys.publicKey;
process.env.JWT_PRIVATE_KEY ||= throwawayKeys.privateKey;
process.env.JWT_REFRESH_SECRET ||= 'swagger-generation-only';

async function generateSwagger() {
  const app = await NestFactory.create(AppModule, { logger: false });

  const documents = {
    'swagger-api.json': coreApiDocument(app),
    'swagger-auth.json': fullApiDocument(app),
  };
  for (const [name, document] of Object.entries(documents)) {
    const file = path.resolve(process.cwd(), '../../packages/api-client', name);
    await fs.writeFile(file, JSON.stringify(document, null, 2));
    console.log(`✅ Swagger Schema generated: ${file}`);
  }

  await app.close();
}

generateSwagger().catch((error: unknown) => {
  console.error('❌ Failed to generate Swagger schema:', error);
  process.exit(1);
});
