import {
  type ArgumentsHost,
  Catch,
  Controller,
  type ExceptionFilter,
  Get,
  Header,
  HttpException,
  HttpStatus,
  Logger,
  Query,
  Req,
  Res,
  UseFilters,
} from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { reportError } from '@repo/error-reporting';
import type { CookieOptions, Request, Response } from 'express';

import { authCookieOptions, sendSession } from '../auth-cookies';
import { CredentialRateLimit } from '../rate-limits';
import { type Attempt, GoogleClient } from './google.client';
import { GoogleProblem, type GoogleProblemCode } from './google-problem';
import { GoogleSignInService } from './google-sign-in.service';

const COOKIE = 'google_sign_in';
/** Of an attempt: choosing an account, and a second factor. */
const ATTEMPT_TTL_MS = 10 * 60 * 1000;

/** Sent only to the routes below. `lax`, as the answer comes from the site of Google. */
const cookieOptions = (): CookieOptions => ({
  ...authCookieOptions(),
  path: '/api/auth/google',
});

/** The sign-in form goes on from here, with a session or with the reason why there is none. */
const backToForm = (res: Response, outcome: 'done' | GoogleProblemCode) =>
  res.redirect(`/workplace/login?google=${outcome}`);

/** These routes are pages for the browser: an error must not leave the person with JSON. */
@Catch()
class BackToFormFilter implements ExceptionFilter {
  catch(error: unknown, host: ArgumentsHost) {
    backToForm(host.switchToHttp().getResponse<Response>(), codeOf(error));
  }
}

function codeOf(error: unknown): GoogleProblemCode {
  if (error instanceof GoogleProblem) return error.code;
  const status = error instanceof HttpException ? error.getStatus() : 500;
  if (status >= 500) {
    new Logger(GoogleController.name).error(
      'Sign-in with Google failed',
      error,
    );
    reportError(error, { operation: 'google-sign-in' });
  }
  return status === (HttpStatus.TOO_MANY_REQUESTS as number)
    ? 'busy'
    : 'failed';
}

/** Two addresses the browser opens, not requests of the API client: `docs/auth.md`. */
@ApiExcludeController()
@Controller('api/auth/google')
@UseFilters(BackToFormFilter)
export class GoogleController {
  constructor(
    private readonly google: GoogleClient,
    private readonly signIn: GoogleSignInService,
  ) {}

  @Get()
  @CredentialRateLimit()
  @Header('Cache-Control', 'no-store')
  async start(@Res() res: Response, @Query('remember') remember?: string) {
    const attempt = this.google.newAttempt();
    const url = await this.google.authorizationUrl(attempt);
    const { state, nonce, verifier } = attempt;
    const kept = [state, nonce, verifier, remember === 'true' ? '1' : '0'];
    res.cookie(COOKIE, kept.join('.'), {
      ...cookieOptions(),
      maxAge: ATTEMPT_TTL_MS,
    });
    res.redirect(url);
  }

  @Get('callback')
  @CredentialRateLimit()
  @Header('Cache-Control', 'no-store')
  async callback(
    @Req() req: Request,
    @Res() res: Response,
    @Query('state') state?: unknown,
    @Query('code') code?: unknown,
    @Query('error') error?: unknown,
  ) {
    const kept = attemptOf(req);
    // An answer to an attempt of another browser would sign the person in to an
    // account that is not theirs
    if (!kept || state !== kept.attempt.state) {
      throw new GoogleProblem('failed');
    }
    res.clearCookie(COOKIE, cookieOptions());
    if (error === 'access_denied') throw new GoogleProblem('cancelled');
    if (typeof code !== 'string') throw new GoogleProblem('failed');

    const identity = await this.google.identify(code, kept.attempt);
    sendSession(res, await this.signIn.signIn(identity, kept.persistent));
    backToForm(res, 'done');
  }
}

function attemptOf(
  req: Request,
): { attempt: Attempt; persistent: boolean } | null {
  const cookies = req.cookies as Record<string, unknown> | undefined;
  const cookie = cookies?.[COOKIE];
  if (typeof cookie !== 'string') return null;
  const [state, nonce, verifier, remember] = cookie.split('.');
  if (!state || !nonce || !verifier) return null;
  return { attempt: { state, nonce, verifier }, persistent: remember === '1' };
}
