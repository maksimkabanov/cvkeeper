import { ApiProperty } from '@nestjs/swagger';

export class Company {
  @ApiProperty({ type: String })
  id: string;

  @ApiProperty({ type: String })
  ownerId: string;
}
