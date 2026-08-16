import { User } from './generated/client';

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
