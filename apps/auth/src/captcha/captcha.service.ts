import { ForbiddenException, Injectable, Logger } from '@nestjs/common';

const VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const REQUEST_TIMEOUT_MS = 5 * 1000;

/** Answers that say nothing about the visitor: our mistake or Cloudflare's. */
const SERVICE_ERRORS = [
  'missing-input-secret',
  'invalid-input-secret',
  'bad-request',
  'internal-error',
];

type VerifyAnswer = { success: boolean; 'error-codes'?: string[] };

/**
 * Cloudflare Turnstile keys from the environment. `null` means the captcha is
 * off: without keys sign-up works as if there were none.
 */
export function readCaptchaConfig(env: NodeJS.ProcessEnv = process.env) {
  const siteKey = env.TURNSTILE_SITE_KEY?.trim();
  const secretKey = env.TURNSTILE_SECRET_KEY?.trim();
  if (!siteKey && !secretKey) return null;
  if (!siteKey || !secretKey) {
    throw new Error(
      'Set both TURNSTILE_SITE_KEY and TURNSTILE_SECRET_KEY, or neither',
    );
  }
  return { siteKey, secretKey };
}

/** Tells people from bots with Cloudflare Turnstile. */
@Injectable()
export class CaptchaService {
  private readonly logger = new Logger(CaptchaService.name);
  private readonly config = readCaptchaConfig();

  /** The public key the form needs; `null` when the captcha is off. */
  get siteKey(): string | null {
    return this.config?.siteKey ?? null;
  }

  /**
   * Rejects with 403 unless Cloudflare accepts the token. When Cloudflare
   * cannot be asked, the visitor passes: an outage there must not stop
   * sign-ups, and the rate limit and the email code still apply.
   */
  async verify(token: string | undefined): Promise<void> {
    if (!this.config) return;
    if (!token) throw new ForbiddenException('Captcha check failed');

    let answer: VerifyAnswer;
    try {
      const response = await fetch(VERIFY_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          secret: this.config.secretKey,
          response: token,
        }),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
      // A refused request has a body too, with the reason in it
      answer = (await response.json()) as VerifyAnswer;
      if (typeof answer?.success !== 'boolean') {
        throw new Error(`unexpected answer, status ${response.status}`);
      }
    } catch (error) {
      this.logger.warn(
        `Captcha not checked, letting through: ${String(error)}`,
      );
      return;
    }

    if (answer.success) return;
    const codes = answer['error-codes'] ?? [];
    if (codes.some((code) => SERVICE_ERRORS.includes(code))) {
      this.logger.error(
        `Captcha not checked, letting through: ${codes.join(', ')}`,
      );
      return;
    }
    throw new ForbiddenException('Captcha check failed');
  }
}
