import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class UsageCounter {
  @ApiProperty({ type: String })
  userId: string;

  @ApiProperty({ type: String })
  metric: string;

  @ApiProperty({ type: Date })
  periodStart: Date;

  @ApiPropertyOptional({ type: Number })
  days?: number;

  @ApiProperty({ type: Number })
  value: number;
}
