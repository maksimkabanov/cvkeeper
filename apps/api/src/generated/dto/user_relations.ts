import { ProfileData } from './profile_data';
import { Resume } from './resume';
import { Job } from './job';
import { UserPreferences } from './user_preferences';
import { ResumeLink } from './resume_link';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class UserRelations {
  @ApiProperty({ isArray: true, type: () => ProfileData })
  profileData: ProfileData[];

  @ApiProperty({ isArray: true, type: () => Resume })
  resumes: Resume[];

  @ApiProperty({ isArray: true, type: () => Job })
  jobs: Job[];

  @ApiPropertyOptional({ type: () => UserPreferences })
  preferences?: UserPreferences;

  @ApiProperty({ isArray: true, type: () => ResumeLink })
  resumeLinks: ResumeLink[];
}
