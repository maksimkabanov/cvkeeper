import { User } from './user';
import { Organization } from './organization';
import { ResumeLink } from './resume_link';
import { Job } from './job';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ProfileDataRelations {
  @ApiProperty({ type: () => User })
  createdBy: User;

  @ApiPropertyOptional({ type: () => Organization })
  organization?: Organization;

  @ApiProperty({ isArray: true, type: () => ResumeLink })
  links: ResumeLink[];

  @ApiProperty({ isArray: true, type: () => Job })
  jobs: Job[];
}
