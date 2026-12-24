import { Organization } from './organization';
import { User } from './user';
import { ProfileData } from './profile_data';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class EmployeeRelations {
  @ApiProperty({ type: () => Organization })
  organization: Organization;

  @ApiPropertyOptional({ type: () => User })
  user?: User;

  @ApiProperty({ isArray: true, type: () => ProfileData })
  profileData: ProfileData[];
}
