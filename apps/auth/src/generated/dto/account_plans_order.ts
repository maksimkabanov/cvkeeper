import { ApiProperty } from '@nestjs/swagger';

export class AccountPlansOrder {
  @ApiProperty({ type: String })
  limitsId: string;

  @ApiProperty({ type: Number })
  version: number;

  @ApiProperty({ type: Boolean })
  confirmed: boolean;
}
