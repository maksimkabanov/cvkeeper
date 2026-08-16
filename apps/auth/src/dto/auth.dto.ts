import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';
import { PrismaModel } from '../generated/dto';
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
    type: () => PrismaModel.User,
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
    type: () => PrismaModel.User,
    nullable: true,
  })
  user!: SafeUser | null;
}

export class LogoutResponseDto {
  @ApiProperty({ example: true })
  success!: boolean;
}
