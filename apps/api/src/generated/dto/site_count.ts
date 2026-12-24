import { ApiProperty } from '@nestjs/swagger';

export class SiteCount {
  @ApiProperty({ type: Date })
  day: Date;

  @ApiProperty({ type: String })
  event: string;

  @ApiProperty({ type: String })
  source: string;

  @ApiProperty({ type: Number })
  count: number;
}
