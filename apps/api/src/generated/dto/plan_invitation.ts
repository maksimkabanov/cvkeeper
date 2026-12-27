import { PlanCode, DurationUnit } from '../client';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class PlanInvitation {
  @ApiProperty({ type: String })
  id: string;

  @ApiProperty({ type: String })
  code: string;

  @ApiProperty({ enum: PlanCode, enumName: 'PlanCode' })
  plan: PlanCode;

  @ApiProperty({ type: Number })
  durationCount: number;

  @ApiProperty({ enum: DurationUnit, enumName: 'DurationUnit' })
  durationUnit: DurationUnit;

  @ApiProperty({ type: Number })
  maxUses: number;

  @ApiProperty({ type: Number })
  uses: number;

  @ApiProperty({ type: Date })
  expiresAt: Date;

  @ApiPropertyOptional({ type: Date })
  revokedAt?: Date;

  @ApiProperty({ type: Date })
  createdAt: Date;
}
