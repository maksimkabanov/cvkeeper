import { ApiProperty } from '@nestjs/swagger';

export class DeletedUser {
  @ApiProperty({ type: String })
  userId: string;

  @ApiProperty({ type: Date })
  deletedAt: Date;
}
