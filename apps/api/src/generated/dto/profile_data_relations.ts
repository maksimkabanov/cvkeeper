import { Organization } from './organization';
import { Resume } from './resume';
import { ApiProperty } from '@nestjs/swagger';

export class ProfileDataRelations {
  @ApiProperty({ type: () => Organization })
  organization: Organization;

  @ApiProperty({ isArray: true, type: () => Resume })
  resumes: Resume[];
}
