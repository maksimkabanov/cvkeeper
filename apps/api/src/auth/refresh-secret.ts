import { getRequiredSecret } from '@repo/common-auth';

/**
 * Refresh tokens are issued and verified only by the auth service, so they use
 * a symmetric secret that no other service has.
 */
export const JWT_REFRESH_SECRET_ENV = 'JWT_REFRESH_SECRET';
export const JWT_REFRESH_ALGORITHM = 'HS256' as const;

export function getJwtRefreshSecret(): string {
  return getRequiredSecret(JWT_REFRESH_SECRET_ENV);
}
