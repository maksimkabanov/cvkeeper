import { Vacancy } from './vacancy';
import { ProfileData } from './profile_data';
import { ApiProperty } from '@nestjs/swagger';

export class VacancyProfileRelations {
  @ApiProperty({ type: () => Vacancy })
  vacancy: Vacancy;

  @ApiProperty({ type: () => ProfileData })
  profile: ProfileData;
}
