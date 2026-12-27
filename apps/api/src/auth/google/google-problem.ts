/**
 * Why a sign-in with Google ended without a session, as the sign-in form gets it
 * in its address (`?google=`):
 * - `cancelled`: the person changed their mind at Google;
 * - `email`: Google cannot tell whose the mailbox is now (`ownsMailbox`);
 * - `company`: the account belongs to a company;
 * - `other`: the account of this email belongs to another account of Google;
 * - `busy`: too many attempts from the address;
 * - `failed`: anything else, such as an attempt that took too long.
 */
export type GoogleProblemCode =
  'cancelled' | 'email' | 'company' | 'other' | 'busy' | 'failed';

export class GoogleProblem extends Error {
  constructor(readonly code: GoogleProblemCode) {
    super(`Sign-in with Google: ${code}`);
  }
}
