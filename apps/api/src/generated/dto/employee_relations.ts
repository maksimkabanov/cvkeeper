import { Organization } from './organization';
import { ProfileData } from './profile_data';
import { ApiProperty } from '@nestjs/swagger';

export class EmployeeRelations {
  @ApiProperty({ type: () => Organization })
  organization: Organization;

  @ApiProperty({ isArray: true, type: () => ProfileData })
  profileData: ProfileData[];
}
