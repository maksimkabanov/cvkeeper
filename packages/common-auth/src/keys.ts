import { createPrivateKey, createPublicKey } from "node:crypto";

/**
 * Access tokens are signed with RS256: only the auth service holds the private
 * key and can issue tokens; every other service gets the public key and can
 * only verify them.
 */
export const JWT_ALGORITHM = "RS256" as const;
export const JWT_PUBLIC_KEY_ENV = "JWT_PUBLIC_KEY";
export const JWT_PRIVATE_KEY_ENV = "JWT_PRIVATE_KEY";

/**
 * Reads a required secret from the environment.
 * Throws instead of falling back to a default, so a service never starts
 * with a guessable key.
 */
export function getRequiredSecret(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(
      `Environment variable ${name} is required but is not set. ` +
        `Set it in the service environment (see .env.example).`,
    );
  }
  return value;
}

/** PEM keys are kept on one line in env files, with "\n" for line breaks. */
function readPem(name: string): string {
  return getRequiredSecret(name).replace(/\\n/g, "\n").trim();
}

function invalidKey(name: string, reason: string): Error {
  return new Error(`Environment variable ${name} ${reason}.`);
}

/** Public key that verifies access tokens. Needed by every service. */
export function getJwtPublicKey(): string {
  const pem = readPem(JWT_PUBLIC_KEY_ENV);
  // createPublicKey() would also accept a private key and derive the public
  // one from it, which would silently hand a verifying service the power to
  // sign. Refuse that explicitly.
  if (pem.includes("PRIVATE KEY")) {
    throw invalidKey(
      JWT_PUBLIC_KEY_ENV,
      "holds a private key; it must hold only the public key",
    );
  }
  let key;
  try {
    key = createPublicKey(pem);
  } catch {
    throw invalidKey(JWT_PUBLIC_KEY_ENV, "is not a valid PEM public key");
  }
  if (key.asymmetricKeyType !== "rsa") {
    throw invalidKey(JWT_PUBLIC_KEY_ENV, "must be an RSA key");
  }
  return pem;
}

/** Private key that signs access tokens. Only the auth service may have it. */
export function getJwtPrivateKey(): string {
  const pem = readPem(JWT_PRIVATE_KEY_ENV);
  let key;
  try {
    key = createPrivateKey(pem);
  } catch {
    throw invalidKey(JWT_PRIVATE_KEY_ENV, "is not a valid PEM private key");
  }
  if (key.asymmetricKeyType !== "rsa") {
    throw invalidKey(JWT_PRIVATE_KEY_ENV, "must be an RSA key");
  }
  return pem;
}

export const RENDERER_KEY_ENV = "RENDERER_KEY";
const RENDERER_KEY_MIN_LENGTH = 32;
const DEVELOPMENT_RENDERER_KEY = "renderer-key-of-a-developer-machine";

/**
 * The secret with which `api` asks `renderer` for a PDF, outside any request
 * of a user. Required in production; elsewhere both sides share a default, as
 * the renderer of a developer machine guards nothing.
 */
export function getRendererKey(env: NodeJS.ProcessEnv = process.env): string {
  const key = env[RENDERER_KEY_ENV]?.trim();
  if (!key && env.NODE_ENV !== "production") return DEVELOPMENT_RENDERER_KEY;
  if (!key || key.length < RENDERER_KEY_MIN_LENGTH) {
    throw invalidKey(
      RENDERER_KEY_ENV,
      `must hold at least ${RENDERER_KEY_MIN_LENGTH} characters in production`,
    );
  }
  return key;
}
