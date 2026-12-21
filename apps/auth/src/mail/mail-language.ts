import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';

/** Languages of the emails, the same as of the interface; the first is the default. */
export const MAIL_LANGUAGES = ['en', 'es', 'fr', 'pt', 'ru'] as const;
export type MailLanguage = (typeof MAIL_LANGUAGES)[number];

/**
 * The language to write to the sender of a request in. The workplace names the
 * language of its interface in `Accept-Language`; other clients send the
 * languages of the browser.
 */
export function languageOf(req: Request): MailLanguage {
  const accepted = req.acceptsLanguages([...MAIL_LANGUAGES]);
  return (
    MAIL_LANGUAGES.find((language) => language === accepted) ??
    MAIL_LANGUAGES[0]
  );
}

export const RequestLanguage = createParamDecorator(
  (_data: unknown, context: ExecutionContext) =>
    languageOf(context.switchToHttp().getRequest<Request>()),
);
