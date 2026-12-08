export const JWT_SECRET_ENV = "JWT_SECRET";
export const JWT_REFRESH_SECRET_ENV = "JWT_REFRESH_SECRET";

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

export function getJwtSecret(): string {
  return getRequiredSecret(JWT_SECRET_ENV);
}

export function getJwtRefreshSecret(): string {
  return getRequiredSecret(JWT_REFRESH_SECRET_ENV);
}
