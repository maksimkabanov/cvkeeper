import { Organization } from './organization';
import { User } from './user';
import { ProfileData } from './profile_data';
import { ProfileDraft } from './profile_draft';
import { EmployeeSkill } from './employee_skill';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class EmployeeRelations {
  @ApiProperty({ type: () => Organization })
  organization: Organization;

  @ApiPropertyOptional({ type: () => User })
  user?: User;

  @ApiProperty({ isArray: true, type: () => ProfileData })
  profileData: ProfileData[];

  @ApiProperty({ isArray: true, type: () => ProfileDraft })
  drafts: ProfileDraft[];

  @ApiProperty({ isArray: true, type: () => EmployeeSkill })
  skills: EmployeeSkill[];
}
