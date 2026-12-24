import { ApiProperty } from '@nestjs/swagger';

export class AccountPlans {
  @ApiProperty({ type: String })
  limitsId: string;

  @ApiProperty({ type: Object })
  plans: object;

  @ApiProperty({ type: Number })
  version: number;
}
