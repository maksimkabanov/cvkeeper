import { ApiProperty } from '@nestjs/swagger';

export class VacancyProfile {
  @ApiProperty({ type: String })
  vacancyId: string;

  @ApiProperty({ type: String })
  profileDataId: string;

  @ApiProperty({ type: Date })
  savedAt: Date;
}
