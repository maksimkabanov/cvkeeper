import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateIf,
} from 'class-validator';

export const EMPLOYEE_NAME_MAX_LENGTH = 200;
export const EMPLOYEE_EMAIL_MAX_LENGTH = 254;

const trimmed = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class CreateEmployeeDto {
  @ApiProperty({
    example: 'Ada Lovelace',
    maxLength: EMPLOYEE_NAME_MAX_LENGTH,
  })
  @Transform(trimmed)
  @IsString()
  @IsNotEmpty()
  @MaxLength(EMPLOYEE_NAME_MAX_LENGTH)
  fullName: string;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    maxLength: EMPLOYEE_EMAIL_MAX_LENGTH,
    description: 'The work email; null for none',
  })
  @Transform(trimmed)
  @IsOptional()
  @IsEmail()
  @MaxLength(EMPLOYEE_EMAIL_MAX_LENGTH)
  email?: string | null;
}

export class UpdateEmployeeDto extends PartialType(CreateEmployeeDto, {
  skipNullProperties: false,
}) {
  // Null would pass as "not given" and reach the database
  @ValidateIf((_object: object, value: unknown) => value !== undefined)
  declare fullName?: string;
}

export class EmployeeDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  fullName: string;

  @ApiProperty({ type: String, nullable: true })
  email: string | null;

  @ApiProperty({ type: 'string', format: 'date-time' })
  createdAt: Date;

  @ApiProperty({ description: 'How many profiles the company has of them' })
  profiles: number;

  @ApiProperty({ description: 'Whether the company made an account for them' })
  hasAccount: boolean;

  @ApiProperty({
    description: 'Whether they work on the profiles of the company',
  })
  manages: boolean;
}

export class EmployeeListDto {
  @ApiProperty({
    type: () => [EmployeeDto],
    description: 'All employees by name: a plan keeps their number small',
  })
  items: EmployeeDto[];

  @ApiProperty({ description: 'How many employees the company may have' })
  limit: number;
}

/** What `auth` asks before it invites somebody. */
export class InvitedEmployeeQueryDto {
  @IsString()
  @MaxLength(100)
  employeeId: string;
}
