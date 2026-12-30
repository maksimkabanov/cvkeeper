import { ApiProperty } from '@nestjs/swagger';

export class Experience {
  @ApiProperty({ type: String })
  userId: string;

  @ApiProperty({ type: Object })
  content: object;

  @ApiProperty({ type: Date })
  createdAt: Date;

  @ApiProperty({ type: Date })
  updatedAt: Date;
}
