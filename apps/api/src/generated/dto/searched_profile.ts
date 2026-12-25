import { ApiProperty } from '@nestjs/swagger';

export class SearchedProfile {
  @ApiProperty({ type: String })
  profileDataId: string;

  @ApiProperty({ type: Object })
  content: object;
}
