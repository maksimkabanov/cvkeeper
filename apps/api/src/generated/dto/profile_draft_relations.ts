import { Organization } from './organization';
import { Employee } from './employee';
import { Notification } from './notification';
import { ApiProperty } from '@nestjs/swagger';

export class ProfileDraftRelations {
  @ApiProperty({ type: () => Organization })
  organization: Organization;

  @ApiProperty({ type: () => Employee })
  employee: Employee;

  @ApiProperty({ isArray: true, type: () => Notification })
  notifications: Notification[];
}
