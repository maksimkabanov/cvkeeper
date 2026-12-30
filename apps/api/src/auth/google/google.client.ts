import { Injectable, Logger } from '@nestjs/common';
import { reportError } from '@repo/error-reporting';
import * as oidc from 'openid-client';

import { siteUrl } from '../mail/email-layout';
import { GoogleProblem } from './google-problem';

/**
 * What Google says of itself at `/.well-known/openid-configuration`. Written here, as none of it has ever changed: so
 * signing in does not depend on one more request.
 */
const GOOGLE: oidc.ServerMetadata = {
  issuer: 'https://accounts.google.com',
  authorization_endpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
  token_endpoint: 'https://oauth2.googleapis.com/token',
};
const REQUEST_TIMEOUT_S = 10;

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

/** The OpenID Connect code flow with Google. The protocol and its checks are those of `openid-client`. */
@Injectable()
export class GoogleClient {
  private readonly logger = new Logger(GoogleClient.name);
  private readonly config = configurationOf(readGoogleConfig());

  get enabled(): boolean {
    return this.config !== null;
  }

  newAttempt(): Attempt {
    return {
      state: oidc.randomState(),
      nonce: oidc.randomNonce(),
      verifier: oidc.randomPKCECodeVerifier(),
    };
  }

  /** The page of Google that asks who the person is. */
  async authorizationUrl({ state, nonce, verifier }: Attempt): Promise<string> {
    const url = oidc.buildAuthorizationUrl(this.required(), {
      redirect_uri: siteUrl(CALLBACK_PATH),
      scope: 'openid email profile',
      state,
      nonce,
      code_challenge: await oidc.calculatePKCECodeChallenge(verifier),
      code_challenge_method: 'S256',
      // Whoever has several accounts of Google picks one, also on a shared computer
      prompt: 'select_account',
    });
    return url.href;
  }

  /** Who came back from Google with `code`. The tokens of Google are not kept. */
  async identify(
    code: string,
    { state, nonce, verifier }: Attempt,
  ): Promise<GoogleIdentity> {
    const callback = new URL(siteUrl(CALLBACK_PATH));
    callback.search = new URLSearchParams({ code, state }).toString();
    let claims: oidc.IDToken | undefined;
    try {
      const tokens = await oidc.authorizationCodeGrant(
        this.required(),
        callback,
        {
          expectedState: state,
          expectedNonce: nonce,
          pkceCodeVerifier: verifier,
          idTokenExpected: true,
        },
      );
      claims = tokens.claims();
    } catch (error) {
      throw this.failure(error);
    }
    if (!claims) throw this.failure(new Error('Google gave no ID token'));
    const { sub, email, name } = claims;
    return {
      sub,
      email: textOf(email),
      name: textOf(name),
      ownsMailbox: ownsMailbox(claims),
    };
  }

  private required(): oidc.Configuration {
    if (!this.config) throw new GoogleProblem('failed');
    return this.config;
  }

  private failure(error: unknown): GoogleProblem {
    if (error instanceof GoogleProblem) return error;
    // A code used twice or too late, as after "back": nothing is wrong with us
    if (
      error instanceof oidc.ResponseBodyError &&
      error.error === 'invalid_grant'
    ) {
      return new GoogleProblem('failed');
    }
    // Nobody can sign in with Google while it lasts: someone has to look. The
    // causes stay out of the log, as they hold what the token says of the person
    const { name, message, code } = error as Error & { code?: unknown };
    this.logger.error(`${name}: ${message} (${String(code)})`);
    reportError(error, { operation: 'google-sign-in' });
    return new GoogleProblem('failed');
  }
}

function configurationOf(key: ReturnType<typeof readGoogleConfig>) {
  if (!key) return null;
  const { clientId, clientSecret } = key;
  const config = new oidc.Configuration(
    GOOGLE,
    clientId,
    undefined,
    oidc.ClientSecretPost(clientSecret),
  );
  config.timeout = REQUEST_TIMEOUT_S;
  return config;
}

const textOf = (claim: unknown) =>
  typeof claim === 'string' ? claim : undefined;

/**
 * Google confirms an address of another provider once and never again, so it may
 * belong to somebody else by now. Of its own mailboxes it knows: Gmail, and the
 * domains of Workspace, which have `hd`
 * (https://developers.google.com/identity/gsi/web/guides/verify-google-id-token).
 */
const ownsMailbox = ({ email, email_verified, hd }: oidc.IDToken): boolean =>
  email_verified === true &&
  (Boolean(hd) ||
    /@(gmail|googlemail)\.com$/i.test(textOf(email)?.trim() ?? ''));
