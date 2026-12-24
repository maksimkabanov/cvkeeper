import { User } from './user';
import { OrganizationManager } from './organization_manager';
import { Employee } from './employee';
import { ProfileData } from './profile_data';
import { ApiProperty } from '@nestjs/swagger';

export class OrganizationRelations {
  @ApiProperty({ isArray: true, type: () => User })
  users: User[];

  @ApiProperty({ isArray: true, type: () => OrganizationManager })
  managers: OrganizationManager[];

  @ApiProperty({ isArray: true, type: () => Employee })
  employees: Employee[];

  @ApiProperty({ isArray: true, type: () => ProfileData })
  profileData: ProfileData[];
}
