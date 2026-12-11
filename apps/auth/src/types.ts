import { User } from './generated/client';

export type SafeUser = Omit<User, 'passwordHash'>;

export type AuthTokens = {
  accessToken: string;
  refreshToken: string;
};

/**
 * Result of a sign-in inside the auth service. The controller puts `tokens`
 * into httpOnly cookies, picks their lifetimes by `persistent` (the "remember
 * me" choice) and sends only `user` in the body.
 */
export type AuthSession = {
  user: SafeUser;
  tokens: AuthTokens;
  persistent: boolean;
};
