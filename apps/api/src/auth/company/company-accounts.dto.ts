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

/** An invitation nobody has accepted yet, and that still can be. */
export class OpenInvitationDto {
  @ApiProperty({ description: 'The employee it is for, as in `api`' })
  employeeId!: string;

  @ApiProperty()
  email!: string;

  @ApiProperty()
  expiresAt!: Date;
}

export class CompanyAccountsDto {
  @ApiProperty({ type: () => [CompanyAccountDto] })
  accounts!: CompanyAccountDto[];

  @ApiProperty({ type: () => [OpenInvitationDto] })
  invitations!: OpenInvitationDto[];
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
