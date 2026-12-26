import { PlanCode } from '../client';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class AccountPlan {
  @ApiProperty({ type: String })
  limitsId: string;

  @ApiProperty({ enum: PlanCode, enumName: 'PlanCode' })
  plan: PlanCode;

  @ApiPropertyOptional({ type: Date })
  endsAt?: Date;

  @ApiPropertyOptional({ type: Date })
  seenAt?: Date;
}
