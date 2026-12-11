import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MinLength,
} from 'class-validator';
import { EMAIL_CODE_PATTERN } from '../email-codes/email-code.service';
import { User } from '../generated/dto/user';
import { SafeUser } from '../types';

// ==========================================
// REQUEST DTOs
// ==========================================

export class LoginDto {
  @ApiProperty({
    type: String,
    description: 'User email',
    example: 'user@example.com',
  })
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
    type: Boolean,
    description:
      'Keep the session on this device: long-lived refresh token in a persistent cookie. Otherwise session cookies are used.',
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  rememberMe?: boolean;
}

export class EmailDto {
  @ApiProperty({ type: String, example: 'user@example.com' })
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

export class RefreshDto {
  @ApiPropertyOptional({
    type: String,
    description: 'Optional refresh token if not in cookies',
    example: 'dGhpcy1pcy1hLXJlZnJlc2gtdG9rZW4=',
  })
  @IsOptional()
  @IsString()
  refreshToken?: string;
}

export class LogoutDto {
  @ApiPropertyOptional({
    type: String,
    description: 'Optional refresh token if not in cookies',
  })
  @IsOptional()
  @IsString()
  refreshToken?: string;
}

// ==========================================
// RESPONSE DTOs
// ==========================================

export class TokensDto {
  @ApiProperty({
    type: String,
    example: 'eyJhbGciOiJIUzI1NiIsIn...',
  })
  accessToken!: string;

  @ApiProperty({
    type: String,
    example: 'dGhpcy1pcy1hLXJlZnJlc2gtdG9rZW4=',
  })
  refreshToken!: string;
}

export class LoginResult {
  @ApiProperty({
    type: () => User,
    nullable: true,
  })
  user!: SafeUser | null;

  @ApiProperty({ type: () => TokensDto })
  tokens!: TokensDto;
}

export class UserProfileResponseDto {
  @ApiProperty({ example: true })
  authenticated!: boolean;

  @ApiPropertyOptional({
    type: () => User,
    nullable: true,
  })
  user!: SafeUser | null;
}

export class RegisterResult {
  @ApiProperty({
    type: String,
    description: 'Where the verification code was sent',
    example: 'user@example.com',
  })
  email!: string;
}

export class SuccessResponseDto {
  @ApiProperty({ example: true })
  success!: boolean;
}

export class LogoutResponseDto {
  @ApiProperty({ example: true })
  success!: boolean;
}
