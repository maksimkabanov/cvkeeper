import { ApiProperty } from '@nestjs/swagger';

export class OrganizationSummaryDto {
  @ApiProperty({ example: 'clx0org000001' })
  id: string;

  @ApiProperty({ example: 'Personal' })
  name: string;

  @ApiProperty({ enum: ['PERSONAL', 'COMPANY'] })
  type: 'PERSONAL' | 'COMPANY';

  @ApiProperty({
    enum: ['OWNER', 'ADMIN', 'MEMBER'],
    description: 'Role of the current user in the organization',
  })
  role: 'OWNER' | 'ADMIN' | 'MEMBER';
}
