import { Membership } from './membership';
import { ProfileData } from './profile_data';
import { Resume } from './resume';
import { ApiProperty } from '@nestjs/swagger';

export class OrganizationRelations {
  @ApiProperty({ isArray: true, type: () => Membership })
  memberships: Membership[];

  @ApiProperty({ isArray: true, type: () => ProfileData })
  profileData: ProfileData[];

  @ApiProperty({ isArray: true, type: () => Resume })
  resumes: Resume[];
}
