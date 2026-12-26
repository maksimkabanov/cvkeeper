import {
  ApiProperty,
  ApiPropertyOptional,
  OmitType,
  PickType,
} from '@nestjs/swagger';
import {
  IsBoolean,
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { EMAIL_CODE_PATTERN } from '../email-codes/email-code.service';
import { NormalizeEmail } from '../email';
import { Feature } from '../generated/client';
import { User } from '../generated/dto/user';
import { AccountPlanDto } from '../plans/account-plans.dto';
import type { SafeUser } from '../types';

// ==========================================
// REQUEST DTOs
// ==========================================

export class LoginDto {
  @ApiProperty({
    type: String,
    description: 'User email',
    example: 'user@example.com',
  })
  @NormalizeEmail()
  @IsEmail()
  email!: string;

  @ApiProperty({
    type: String,
    description: 'User password',
    minLength: 6,
    example: 'password123',
  })
  @IsString()
  @MinLength(6)
  password!: string;

  @ApiPropertyOptional({
    type: Boolean,
    description:
      'Keep the session on this device: long-lived refresh token in a persistent cookie. Otherwise session cookies are used.',
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  rememberMe?: boolean;
}

export class RegisterDto {
  @ApiProperty({
    type: String,
    example: 'John Doe',
    minLength: 2,
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  name!: string;

  @ApiProperty({
    type: String,
    example: 'user@example.com',
  })
  @NormalizeEmail()
  @IsEmail()
  email!: string;

  @ApiProperty({
    type: String,
    example: 'password123',
    minLength: 6,
  })
  @IsString()
  @MinLength(6)
  password!: string;

  @ApiPropertyOptional({
    type: String,
    description:
      'Cloudflare Turnstile token; required when `GET /api/auth/captcha` returns a site key',
    maxLength: 2048,
  })
  @IsOptional()
  @IsString()
  @MaxLength(2048)
  captchaToken?: string;
}

export class EmailDto {
  @ApiProperty({ type: String, example: 'user@example.com' })
  @NormalizeEmail()
  @IsEmail()
  email!: string;
}

const codeProperty = {
  type: String,
  description: '6-digit code from the email',
  example: '123456',
  pattern: '^\\d{6}$',
} as const;

export class VerifyEmailDto {
  @ApiProperty({ type: String, example: 'user@example.com' })
  @NormalizeEmail()
  @IsEmail()
  email!: string;

  @ApiProperty(codeProperty)
  @IsString()
  @Matches(EMAIL_CODE_PATTERN)
  code!: string;

  @ApiPropertyOptional({
    type: Boolean,
    description:
      'Keep the session on this device: long-lived refresh token in a persistent cookie. Otherwise session cookies are used.',
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  rememberMe?: boolean;
}

export class ResetPasswordDto {
  @ApiProperty({ type: String, example: 'user@example.com' })
  @NormalizeEmail()
  @IsEmail()
  email!: string;

  @ApiProperty(codeProperty)
  @IsString()
  @Matches(EMAIL_CODE_PATTERN)
  code!: string;

  @ApiProperty({
    type: String,
    description: 'New password',
    minLength: 6,
    example: 'newPassword123',
  })
  @IsString()
  @MinLength(6)
  password!: string;
}

export class DeleteAccountDto {
  @ApiProperty({
    type: String,
    description: 'Current password, to confirm the deletion',
    example: 'password123',
  })
  @IsString()
  @IsNotEmpty()
  password!: string;
}

export class ChangePasswordDto {
  @ApiProperty({
    type: String,
    description: 'Current password',
    example: 'password123',
  })
  @IsString()
  @IsNotEmpty()
  currentPassword!: string;

  @ApiProperty({
    type: String,
    description: 'New password',
    minLength: 6,
    example: 'newPassword123',
  })
  @IsString()
  @MinLength(6)
  newPassword!: string;
}

export class ChangeEmailDto {
  @ApiProperty({
    type: String,
    description: 'New email; the code is sent there',
    example: 'new@example.com',
  })
  @NormalizeEmail()
  @IsEmail()
  newEmail!: string;

  @ApiProperty({
    type: String,
    description: 'Current password',
    example: 'password123',
  })
  @IsString()
  @IsNotEmpty()
  currentPassword!: string;
}

export class ConfirmEmailChangeDto {
  @ApiProperty(codeProperty)
  @IsString()
  @Matches(EMAIL_CODE_PATTERN)
  code!: string;
}

// ==========================================
// RESPONSE DTOs
// ==========================================

/** Body of a sign-in answer. The tokens travel only in httpOnly cookies. */
/** What a client sees of the account: `SafeUser`. */
export class AccountDto extends PickType(User, [
  'id',
  'name',
  'email',
  'emailVerified',
  'createdAt',
  'updatedAt',
] as const) {}

/** The account of the session, as `GET /api/auth/me` answers: `CurrentAccount`. */
export class CurrentAccountDto extends OmitType(AccountDto, [
  'email',
] as const) {
  /** Only a deleted account has none, and that one has no session. */
  @ApiProperty({ type: String })
  email!: string;

  @ApiPropertyOptional({
    type: Boolean,
    enum: [true],
    description:
      'Only in the answer to an admin: shows the menu of the admin pages. Access is checked by each admin route.',
  })
  admin?: true;

  @ApiPropertyOptional({
    type: Boolean,
    enum: [true],
    description:
      'Only for an account a company made for an employee: its email cannot be changed, and only the company deletes it.',
  })
  ofCompany?: true;

  @ApiPropertyOptional({
    enum: Feature,
    enumName: 'Feature',
    isArray: true,
    description:
      'Only when there are any: rare tools the interface offers to this account.',
  })
  features?: Feature[];

  @ApiPropertyOptional({
    type: () => [AccountPlanDto],
    description:
      'Only when there are any: plans given to the account that the person was not told about yet, the best first. The owner of a company may have one of a person among them, which does not count.',
  })
  newPlans?: AccountPlanDto[];
}

export class LoginResult {
  @ApiProperty({ type: () => AccountDto })
  user!: SafeUser;
}

export class RegisterResult {
  @ApiProperty({
    type: String,
    description: 'Where the verification code was sent',
    example: 'user@example.com',
  })
  email!: string;

  @ApiProperty({
    description:
      'The code went, or may still go, through our own mail server: tell the user to look in the spam folder',
  })
  checkSpam!: boolean;
}

export class CaptchaConfigDto {
  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Cloudflare Turnstile site key; null when the captcha is off',
  })
  siteKey!: string | null;
}

export class SuccessResponseDto {
  @ApiProperty({ example: true })
  success!: boolean;
}

/** The answer of a route that emails a code. */
export class CodeSentDto extends SuccessResponseDto {
  @ApiProperty({
    description:
      'The code went, or may still go, through our own mail server: tell the user to look in the spam folder',
  })
  checkSpam!: boolean;
}

/** Body of the 403 of `login` for an account its company has stopped. */
export class AccountDeactivatedDto {
  @ApiProperty({ example: 403 })
  statusCode!: number;

  @ApiProperty()
  message!: string;

  @ApiProperty({ enum: ['ACCOUNT_DEACTIVATED'] })
  code!: 'ACCOUNT_DEACTIVATED';
}

/** Body of the 403 of `login` for an email that is not verified yet. */
export class EmailNotVerifiedDto {
  @ApiProperty({ example: 403 })
  statusCode!: number;

  @ApiProperty({ example: 'Email is not verified' })
  message!: string;

  @ApiProperty({
    description:
      'The code went, or may still go, through our own mail server: tell the user to look in the spam folder',
  })
  checkSpam!: boolean;
}
