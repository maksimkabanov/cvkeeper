import { applyDecorators } from '@nestjs/common';
import { ApiProperty, type ApiPropertyOptions } from '@nestjs/swagger';
import { IsString, MinLength, ValidateBy } from 'class-validator';

const PASSWORD_MIN_LENGTH = 6;

/** bcrypt leaves out what comes after, so any other ending would sign in too. */
const PASSWORD_MAX_BYTES = 72;

/**
 * DTO decorator for a password that is being set. Not for one that is checked:
 * accounts from before the limit may have a longer one.
 */
export const NewPassword = (options: ApiPropertyOptions = {}) =>
  applyDecorators(
    ApiProperty({
      type: String,
      minLength: PASSWORD_MIN_LENGTH,
      description: `At most ${PASSWORD_MAX_BYTES} bytes in UTF-8`,
      example: 'newPassword123',
      ...options,
    }),
    IsString(),
    MinLength(PASSWORD_MIN_LENGTH),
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
