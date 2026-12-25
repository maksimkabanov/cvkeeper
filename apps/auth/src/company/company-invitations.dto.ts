import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsEmail,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

import { NormalizeEmail } from '../email';

export class SendCompanyInvitationDto {
  @ApiProperty({ description: 'Whom it is for, as in `api`', maxLength: 100 })
  @IsString()
  @MaxLength(100)
  employeeId!: string;

  @ApiProperty({ example: 'ada@example.com', maxLength: 254 })
  @NormalizeEmail()
  @IsEmail()
  @MaxLength(254)
  email!: string;
}

export const INVITATION_REFUSALS = [
  'EMAIL_TAKEN',
  'HAS_ACCOUNT',
  'OTHER_EMAIL',
] as const;

/** Body of the 409 of an invitation. */
export class CompanyInvitationRefusedDto {
  @ApiProperty({ example: 409 })
  statusCode!: number;

  @ApiProperty()
  message!: string;

  @ApiProperty({
    enum: INVITATION_REFUSALS,
    description:
      'EMAIL_TAKEN: the email already has an account, nobody is told whose; HAS_ACCOUNT: the employee can sign in already; OTHER_EMAIL: the employee has a stopped account of another email',
  })
  code!: (typeof INVITATION_REFUSALS)[number];
}

/** What the person who got the link sees before they accept. */
export class CompanyInvitationDto {
  @ApiProperty()
  companyName!: string;

  @ApiProperty({ description: 'The name the company gave the person' })
  name!: string;

  @ApiProperty({ description: 'What the person will sign in with' })
  email!: string;

  @ApiProperty()
  expiresAt!: Date;

  @ApiProperty({
    description: 'Whether it lets a stopped account in again, with all it has',
  })
  returning!: boolean;
}

/** In a body, not in the address, which servers write to their logs. */
export class CompanyInvitationCodeDto {
  @ApiProperty({ description: 'The end of the link', maxLength: 100 })
  @IsString()
  @MaxLength(100)
  code!: string;
}

export class AcceptCompanyInvitationDto extends CompanyInvitationCodeDto {
  @ApiProperty({ minLength: 6, description: 'Of the account from now on' })
  @IsString()
  @MinLength(6)
  password!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  rememberMe?: boolean;
}
