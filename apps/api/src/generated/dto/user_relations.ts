import { ProfileData } from './profile_data';
import { Resume } from './resume';
import { ApiProperty } from '@nestjs/swagger';

export class UserRelations {
  @ApiProperty({ isArray: true, type: () => ProfileData })
  profileData: ProfileData[];

  @ApiProperty({ isArray: true, type: () => Resume })
  resumes: Resume[];
}
