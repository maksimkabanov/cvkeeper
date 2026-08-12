import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';
import { User } from '@repo/database';
import { PrismaModel } from '@repo/database';

// ==========================================
// REQUEST DTOs
// ==========================================

export class LoginDto {
  @ApiProperty({ description: 'User email', example: 'user@example.com' })
  @IsEmail()
  email!: string;

  @ApiProperty({
    description: 'User password',
    minLength: 6,
    example: 'password123',
  })
  @IsString()
  @MinLength(6)
  password!: string;
}

export class RegisterDto {
  @ApiProperty({ example: 'John Doe', minLength: 2 })
  @IsString()
  @MinLength(2)
  name!: string;

  @ApiProperty({ example: 'user@example.com' })
  @IsEmail()
  @IsNotEmpty()
  email!: string;

  @ApiProperty({ example: 'password123', minLength: 6 })
  @IsString()
  @MinLength(6)
  password!: string;
}

export class RefreshDto {
  @ApiPropertyOptional({
    description: 'Optional refresh token if not in cookies',
    example: 'dGhpcy1pcy1hLXJlZnJlc2gtdG9rZW4=',
  })
  @IsOptional()
  @IsString()
  refreshToken?: string;
}

export class LogoutDto {
  @ApiPropertyOptional({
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
  @ApiProperty({ example: 'eyJhbGciOiJIUzI1NiIsIn...' })
  accessToken!: string;

  @ApiProperty({ example: 'dGhpcy1pcy1hLXJlZnJlc2gtdG9rZW4=' })
  refreshToken!: string;
}

export class LoginResult {
  @ApiProperty({
    example: {
      id: '123e4567-e89b-12d3-a456-426614174000',
      email: 'user@example.com',
      name: 'John Doe',
    },
    type: () => PrismaModel.User,
    nullable: true,
  })
  user!: User | null;

  @ApiProperty({ type: () => TokensDto })
  tokens!: TokensDto;
}

export class UserProfileResponseDto {
  @ApiProperty({ example: true })
  authenticated!: boolean;

  @ApiPropertyOptional({ type: () => PrismaModel.User, nullable: true })
  user!: PrismaModel.User | null;
}

export class LogoutResponseDto {
  @ApiProperty({ example: true })
  success!: boolean;
}
