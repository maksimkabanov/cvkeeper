import { User } from './generated/client';
import type { LoginResult } from './dto/auth.dto';

export type AuthTokens = {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  tokenType: 'Bearer';
};

export class AuthError extends Error {
  constructor(
    message: string,
    readonly code:
      | 'INVALID_CREDENTIALS'
      | 'EMAIL_EXISTS'
      | 'INVALID_REFRESH'
      | 'USER_NOT_FOUND',
  ) {
    super(message);
    this.name = 'AuthError';
  }
}

export type SafeUser = Omit<User, 'passwordHash'>;

/**
 * Result of login, register and refresh inside the auth service. `persistent`
 * is the "remember me" choice: the controller uses it to pick cookie lifetimes
 * and does not send it to the client.
 */
export type AuthSession = LoginResult & { persistent: boolean };
