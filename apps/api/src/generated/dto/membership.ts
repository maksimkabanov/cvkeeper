import { MembershipRole } from '../client';
import { ApiProperty } from '@nestjs/swagger';

export class Membership {
  @ApiProperty({ type: String })
  orgId: string;

  @ApiProperty({ type: String })
  userId: string;

  @ApiProperty({ enum: MembershipRole, enumName: 'MembershipRole' })
  role: MembershipRole;

  @ApiProperty({ type: Date })
  createdAt: Date;
}
