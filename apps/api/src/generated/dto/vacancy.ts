import { ApiProperty } from '@nestjs/swagger';

export class Vacancy {
  @ApiProperty({ type: String })
  id: string;

  @ApiProperty({ type: String })
  userId: string;

  @ApiProperty({ type: String })
  hash: string;

  @ApiProperty({ type: String })
  text: string;

  @ApiProperty({ type: String })
  title: string;

  @ApiProperty({ type: String })
  company: string;

  @ApiProperty({ type: Date })
  createdAt: Date;

  @ApiProperty({ type: Date })
  usedAt: Date;
}
