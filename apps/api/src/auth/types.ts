import type { Feature } from '../generated/client';
import type { AccountPlanDto } from './plans/account-plans.dto';
import type { ActiveUser } from './users';

/** What a client may see of the account. */
export type SafeUser = Pick<
  ActiveUser,
  'id' | 'name' | 'email' | 'emailVerified' | 'createdAt' | 'updatedAt'
>;

/**
 * The account of the session; `admin` is only in the answer to an admin,
 * `google` only to who signs in with Google too, `noPassword` only to who does so alone,
 * `ofCompany` only to an employee whose company made the account, `features`
 * only to who was given any, `newPlans` only to who was not told of a plan yet.
 */
export type CurrentAccount = SafeUser & {
  admin?: true;
  google?: true;
  noPassword?: true;
  ofCompany?: true;
  features?: Feature[];
  newPlans?: AccountPlanDto[];
};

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
