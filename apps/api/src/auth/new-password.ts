import { applyDecorators } from '@nestjs/common';
import { ApiProperty, type ApiPropertyOptions } from '@nestjs/swagger';
import { IsString, ValidateBy } from 'class-validator';

const PASSWORD_MIN_LENGTH = 8;

/** bcrypt leaves out what comes after, so any other ending would sign in too. */
const PASSWORD_MAX_BYTES = 72;

/** Three digits in order, up or down. */
const DIGITS_IN_ORDER =
  /012|123|234|345|456|567|678|789|987|876|765|654|543|432|321|210/;

/** The forms show the same rules: change `packages/ui/src/lib/password.ts` too. */
const isStrongEnough = (password: string): boolean =>
  [...password].length >= PASSWORD_MIN_LENGTH &&
  /\p{Lu}/u.test(password) &&
  /\p{Ll}/u.test(password) &&
  /\d/.test(password) &&
  !DIGITS_IN_ORDER.test(password);

/**
 * DTO decorator for a password that is being set. Not for one that is checked:
 * accounts from before a rule may have one that breaks it.
 */
export const NewPassword = (options: ApiPropertyOptions = {}) =>
  applyDecorators(
    ApiProperty({
      type: String,
      minLength: PASSWORD_MIN_LENGTH,
      description:
        'An uppercase letter, a lowercase letter and a digit, without three digits in order such as 123 or 987. ' +
        `At most ${PASSWORD_MAX_BYTES} bytes in UTF-8`,
      example: 'newPassword482',
      ...options,
    }),
    IsString(),
    ValidateBy({
      name: 'strongEnough',
      validator: {
        validate: (value: unknown) =>
          typeof value === 'string' && isStrongEnough(value),
        defaultMessage: () =>
          `$property must have at least ${PASSWORD_MIN_LENGTH} characters, an uppercase letter, a lowercase letter ` +
          'and a digit, and no three digits in order',
      },
    }),
    ValidateBy({
      name: 'maxBytes',
      validator: {
        validate: (value: unknown) =>
          typeof value === 'string' &&
          Buffer.byteLength(value) <= PASSWORD_MAX_BYTES,
        defaultMessage: () =>
          `$property must be at most ${PASSWORD_MAX_BYTES} bytes long`,
      },
    }),
  );
