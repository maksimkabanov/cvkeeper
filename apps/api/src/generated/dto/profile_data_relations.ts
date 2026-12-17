import { Organization } from './organization';
import { Resume } from './resume';
import { ApiPropertyOptional, ApiProperty } from '@nestjs/swagger';

export class ProfileDataRelations {
  @ApiPropertyOptional({ type: () => Organization })
  organization?: Organization;

  @ApiProperty({ isArray: true, type: () => Resume })
  resumes: Resume[];
}
