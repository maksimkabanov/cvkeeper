import { generateKeyPairSync } from 'node:crypto';

// The whole api does not start without keys. Tests that sign tokens set a pair
// of their own over these.
const keys = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});
process.env.JWT_PUBLIC_KEY ||= keys.publicKey;
process.env.JWT_PRIVATE_KEY ||= keys.privateKey;
process.env.JWT_REFRESH_SECRET ||= 'test-refresh-secret';
