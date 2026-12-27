import { ApiProperty } from '@nestjs/swagger';

export class UnconfirmedAccounts {
  @ApiProperty({ type: Date })
  day: Date;

  @ApiProperty({ type: Number })
  count: number;
}
