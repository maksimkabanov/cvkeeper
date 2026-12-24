import { ManagerRole } from '../client';
import { ApiProperty } from '@nestjs/swagger';

export class OrganizationManager {
  @ApiProperty({ type: String })
  userId: string;

  @ApiProperty({ type: String })
  organizationId: string;

  @ApiProperty({ enum: ManagerRole, enumName: 'ManagerRole' })
  role: ManagerRole;
}
