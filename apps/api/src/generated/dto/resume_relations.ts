import { Organization } from './organization';
import { ProfileData } from './profile_data';
import { ApiProperty } from '@nestjs/swagger';

export class ResumeRelations {
  @ApiProperty({ type: () => Organization })
  organization: Organization;

  @ApiProperty({ type: () => ProfileData })
  profileData: ProfileData;
}
