#!/usr/bin/env node
// Generates the RS256 key pair for access tokens, a refresh-token secret and
// the secret between api and renderer,
// printed as one-line .env entries ("\n" stands for a line break).
//
//   node scripts/generate-jwt-keys.mjs
//
// JWT_PRIVATE_KEY and JWT_REFRESH_SECRET go only to the auth service.
// JWT_PUBLIC_KEY goes to every service that verifies tokens.
// RENDERER_KEY goes to api and renderer.
import { generateKeyPairSync, randomBytes } from "node:crypto";

const { publicKey, privateKey } = generateKeyPairSync("rsa", {
  modulusLength: 2048,
  publicKeyEncoding: { type: "spki", format: "pem" },
  privateKeyEncoding: { type: "pkcs8", format: "pem" },
});

const oneLine = (pem) => pem.trim().replace(/\n/g, "\\n");

console.log(`JWT_PUBLIC_KEY="${oneLine(publicKey)}"`);
console.log(`JWT_PRIVATE_KEY="${oneLine(privateKey)}"`);
console.log(`JWT_REFRESH_SECRET="${randomBytes(48).toString("base64")}"`);
console.log(`RENDERER_KEY="${randomBytes(32).toString("hex")}"`);
