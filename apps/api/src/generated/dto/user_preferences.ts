import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class UserPreferences {
  @ApiProperty({ type: String })
  userId: string;

  @ApiPropertyOptional({ type: Object })
  profileList?: object;

  @ApiPropertyOptional({ type: Object })
  print?: object;

  @ApiProperty({ type: Date })
  updatedAt: Date;
}
