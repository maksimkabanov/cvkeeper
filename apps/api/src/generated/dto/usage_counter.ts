import { ApiProperty } from '@nestjs/swagger';

export class UsageCounter {
  @ApiProperty({ type: String })
  userId: string;

  @ApiProperty({ type: String })
  metric: string;

  @ApiProperty({ type: Date })
  periodStart: Date;

  @ApiProperty({ type: Number })
  value: number;
}
