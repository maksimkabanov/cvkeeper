import { Organization } from './organization';
import { Employee } from './employee';
import { ProfileData } from './profile_data';
import { Notification } from './notification';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ProfileDraftRelations {
  @ApiProperty({ type: () => Organization })
  organization: Organization;

  @ApiProperty({ type: () => Employee })
  employee: Employee;

  @ApiPropertyOptional({ type: () => ProfileData })
  basedOn?: ProfileData;

  @ApiProperty({ isArray: true, type: () => Notification })
  notifications: Notification[];
}
