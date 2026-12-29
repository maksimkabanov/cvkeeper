import { User } from './user';
import { Job } from './job';
import { VacancyProfile } from './vacancy_profile';
import { ApiProperty } from '@nestjs/swagger';

export class VacancyRelations {
  @ApiProperty({ type: () => User })
  user: User;

  @ApiProperty({ isArray: true, type: () => Job })
  jobs: Job[];

  @ApiProperty({ isArray: true, type: () => VacancyProfile })
  profiles: VacancyProfile[];
}
