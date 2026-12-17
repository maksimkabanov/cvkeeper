import { ProfileData } from './profile_data';
import { Resume } from './resume';
import { UsageCounter } from './usage_counter';
import { Job } from './job';
import { ApiProperty } from '@nestjs/swagger';

export class UserRelations {
  @ApiProperty({ isArray: true, type: () => ProfileData })
  profileData: ProfileData[];

  @ApiProperty({ isArray: true, type: () => Resume })
  resumes: Resume[];

  @ApiProperty({ isArray: true, type: () => UsageCounter })
  usage: UsageCounter[];

  @ApiProperty({ isArray: true, type: () => Job })
  jobs: Job[];
}
