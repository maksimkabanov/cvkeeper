import { ApiProperty } from '@nestjs/swagger';

export class PlanInvitationUse {
  @ApiProperty({ type: String })
  invitationId: string;

  @ApiProperty({ type: String })
  limitsId: string;

  @ApiProperty({ type: Date })
  usedAt: Date;
}
