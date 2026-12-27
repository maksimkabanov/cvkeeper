import { Injectable, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { reportError } from '@repo/error-reporting';
import * as crypto from 'crypto';

import { siteUrl } from '../mail/email-layout';
import { GoogleProblem } from './google-problem';

const AUTHORIZATION_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const ISSUERS = ['https://accounts.google.com', 'accounts.google.com'];
const REQUEST_TIMEOUT_MS = 10 * 1000;

/** Registered with Google letter for letter (`deploy/README.md`, Sign-in with Google). */
const CALLBACK_PATH = '/api/auth/google/callback';

/** What the browser keeps while the person is at Google; `callback` accepts no answer without it. */
export type Attempt = { state: string; nonce: string; verifier: string };

/** What Google says of the person. */
export type GoogleIdentity = {
  /** Never changes and is never given to anyone else, unlike the email. */
  sub: string;
  email?: string;
  name?: string;
  /** Whether Google itself runs the mailbox, so that nobody else can have it now. */
  ownsMailbox: boolean;
};

type Claims = {
  iss?: string;
  aud?: string;
  exp?: number;
  nonce?: string;
  sub?: string;
  email?: string;
  email_verified?: boolean;
  hd?: string;
  name?: string;
};

/** The key from the environment. `null` means that sign-in with Google is off. */
export function readGoogleConfig(env: NodeJS.ProcessEnv = process.env) {
  const clientId = env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = env.GOOGLE_CLIENT_SECRET?.trim();
  if (!clientId && !clientSecret) return null;
  if (!clientId || !clientSecret) {
    throw new Error(
      'Set both GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET, or neither',
    );
  }
  return { clientId, clientSecret };
}

/** The OpenID Connect code flow with Google. */
@Injectable()
export class GoogleClient {
  private readonly logger = new Logger(GoogleClient.name);
  private readonly config = readGoogleConfig();

  constructor(private readonly jwt: JwtService) {}

  get enabled(): boolean {
    return this.config !== null;
  }

  newAttempt(): Attempt {
    const random = () => crypto.randomBytes(32).toString('base64url');
    return { state: random(), nonce: random(), verifier: random() };
  }

  /** The page of Google that asks who the person is. */
  authorizationUrl({ state, nonce, verifier }: Attempt): string {
    const { clientId } = this.required();
    const query = new URLSearchParams({
      client_id: clientId,
      redirect_uri: siteUrl(CALLBACK_PATH),
      response_type: 'code',
      scope: 'openid email profile',
      state,
      nonce,
      code_challenge: crypto
        .createHash('sha256')
        .update(verifier)
        .digest('base64url'),
      code_challenge_method: 'S256',
      // Whoever has several accounts of Google picks one, also on a shared computer
      prompt: 'select_account',
    });
    return `${AUTHORIZATION_URL}?${query}`;
  }

  /** Who came back from Google with `code`. The tokens of Google are not kept. */
  async identify(
    code: string,
    { nonce, verifier }: Attempt,
  ): Promise<GoogleIdentity> {
    const claims = this.claimsOf(await this.exchange(code, verifier));
    const { clientId } = this.required();
    // The token came from Google itself over TLS, so its signature needs no
    // check (OpenID Connect Core, 3.1.3.7); what it says does
    if (
      !claims?.sub ||
      !ISSUERS.includes(claims.iss ?? '') ||
      claims.aud !== clientId ||
      !((claims.exp ?? 0) * 1000 > Date.now()) ||
      claims.nonce !== nonce
    ) {
      throw this.failure('An ID token of Google that is not for us');
    }
    const { sub, email, name } = claims;
    return { sub, email, name, ownsMailbox: ownsMailbox(claims) };
  }

  private required() {
    if (!this.config) throw new GoogleProblem('failed');
    return this.config;
  }

  private async exchange(code: string, verifier: string): Promise<string> {
    const { clientId, clientSecret } = this.required();
    let status: number;
    let answer: { id_token?: unknown; error?: unknown };
    try {
      const response = await fetch(TOKEN_URL, {
        method: 'POST',
        body: new URLSearchParams({
          grant_type: 'authorization_code',
          code,
          code_verifier: verifier,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: siteUrl(CALLBACK_PATH),
        }),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
      status = response.status;
      answer = (await response.json()) as typeof answer;
    } catch {
      throw this.failure('Google did not answer');
    }
    if (typeof answer?.id_token === 'string') return answer.id_token;
    // A code used twice or too late, as after "back": nothing is wrong with us
    if (answer?.error === 'invalid_grant') throw new GoogleProblem('failed');
    throw this.failure(`Google gave no ID token, status ${status}`);
  }

  private claimsOf(idToken: string): Claims | null {
    return this.jwt.decode<Claims | null>(idToken);
  }

  /** Nobody can sign in with Google while it lasts: someone has to look. */
  private failure(message: string): GoogleProblem {
    this.logger.error(message);
    reportError(new Error(message), { operation: 'google-sign-in' });
    return new GoogleProblem('failed');
  }
}

/**
 * Google confirms an address of another provider once and never again, so it may
 * belong to somebody else by now. Of its own mailboxes it knows: Gmail, and the
 * domains of Workspace, which have `hd`
 * (https://developers.google.com/identity/gsi/web/guides/verify-google-id-token).
 */
const ownsMailbox = ({ email, email_verified, hd }: Claims): boolean =>
  email_verified === true &&
  (Boolean(hd) || /@(gmail|googlemail)\.com$/i.test(email?.trim() ?? ''));
