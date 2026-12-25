import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CompanyInvitation {
  @ApiProperty({ type: String })
  id: string;

  @ApiProperty({ type: String })
  codeHash: string;

  @ApiProperty({ type: String })
  companyId: string;

  @ApiProperty({ type: String })
  companyName: string;

  @ApiProperty({ type: String })
  employeeId: string;

  @ApiProperty({ type: String })
  name: string;

  @ApiProperty({ type: String })
  email: string;

  @ApiProperty({ type: String })
  limitsId: string;

  @ApiProperty({ type: String })
  emailHash: string;

  @ApiProperty({ type: Date })
  expiresAt: Date;

  @ApiPropertyOptional({ type: Date })
  acceptedAt?: Date;

  @ApiPropertyOptional({ type: Date })
  revokedAt?: Date;

  @ApiProperty({ type: Date })
  createdAt: Date;
}
