import { PlanCode, PlanRequestSource } from '../client';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class PlanRequest {
  @ApiProperty({ type: String })
  id: string;

  @ApiProperty({ type: String })
  userId: string;

  @ApiProperty({ enum: PlanCode, enumName: 'PlanCode' })
  plan: PlanCode;

  @ApiProperty({ type: Number })
  priceCents: number;

  @ApiProperty({ enum: PlanRequestSource, enumName: 'PlanRequestSource' })
  source: PlanRequestSource;

  @ApiProperty({ type: Date })
  createdAt: Date;

  @ApiPropertyOptional({ type: Date })
  closedAt?: Date;
}
