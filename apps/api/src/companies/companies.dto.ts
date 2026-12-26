import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { Equals, IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { ManagerRole } from '../generated/client';

export const COMPANY_NAME_MAX_LENGTH = 100;

export class CompanyNameDto {
  @ApiProperty({ example: 'Acme', maxLength: COMPANY_NAME_MAX_LENGTH })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(COMPANY_NAME_MAX_LENGTH)
  name: string;
}

export class CreateCompanyDto extends CompanyNameDto {
  @ApiProperty({
    enum: [true],
    description:
      'The user was told that the account and all its profiles will belong to the company, for good',
  })
  @Equals(true)
  accepted: true;
}

export class CompanyDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiPropertyOptional({
    enum: ManagerRole,
    enumName: 'ManagerRole',
    description:
      'Absent when the user may not manage the company, and reads only what it shares with them',
  })
  role?: ManagerRole;
}

export class CompanyStatusDto {
  @ApiProperty({
    description: 'Whether the account has a company or may make one',
  })
  enabled: boolean;

  @ApiPropertyOptional({
    type: () => CompanyDto,
    description: 'The company of the user; absent for an individual',
  })
  company?: CompanyDto;
}
