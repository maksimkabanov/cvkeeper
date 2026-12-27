import { ApiProperty } from '@nestjs/swagger';

export class AccountDeletion {
  @ApiProperty({ type: String })
  userId: string;

  @ApiProperty({ type: Date })
  requestedAt: Date;
}
