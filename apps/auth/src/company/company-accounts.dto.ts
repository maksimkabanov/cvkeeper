import { ApiProperty } from '@nestjs/swagger';

/** The account of an employee, as the owner of the company sees it. */
export class CompanyAccountDto {
  @ApiProperty({ description: 'The employee it is for, as in `api`' })
  employeeId!: string;

  @ApiProperty()
  email!: string;

  @ApiProperty({ description: 'Whether the person can sign in' })
  active!: boolean;
}

export class CompanyAccountsDto {
  @ApiProperty({ type: () => [CompanyAccountDto] })
  accounts!: CompanyAccountDto[];
}

/** Body of the 403 for what only the company may do with its account. */
export class CompanyAccountRefusedDto {
  @ApiProperty({ example: 403 })
  statusCode!: number;

  @ApiProperty()
  message!: string;

  @ApiProperty({ enum: ['COMPANY_ACCOUNT'] })
  code!: 'COMPANY_ACCOUNT';
}
