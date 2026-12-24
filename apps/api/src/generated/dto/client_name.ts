import { ApiProperty } from '@nestjs/swagger';

export class ClientName {
  @ApiProperty({ type: String })
  organizationId: string;

  @ApiProperty({ type: String })
  key: string;

  @ApiProperty({ type: String })
  name: string;

  @ApiProperty({ type: String })
  shownAs: string;
}
