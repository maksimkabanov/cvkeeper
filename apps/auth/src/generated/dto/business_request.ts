import { PlanCode, BusinessTask } from '../client';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class BusinessRequest {
  @ApiProperty({ type: String })
  id: string;

  @ApiProperty({ type: String })
  name: string;

  @ApiProperty({ type: String })
  email: string;

  @ApiProperty({ type: String })
  company: string;

  @ApiPropertyOptional({ type: String })
  website?: string;

  @ApiPropertyOptional({ type: String })
  position?: string;

  @ApiPropertyOptional({ enum: PlanCode, enumName: 'PlanCode' })
  plan?: PlanCode;

  @ApiPropertyOptional({ type: Number })
  priceCents?: number;

  @ApiProperty({ isArray: true, enum: BusinessTask, enumName: 'BusinessTask' })
  tasks: BusinessTask[];

  @ApiPropertyOptional({ type: String })
  comment?: string;

  @ApiProperty({ type: String })
  language: string;

  @ApiProperty({ type: Date })
  createdAt: Date;

  @ApiPropertyOptional({ type: Date })
  answeredAt?: Date;
}
