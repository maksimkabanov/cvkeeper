import { User } from './user';
import { Organization } from './organization';
import { ResumeLink } from './resume_link';
import { ApiPropertyOptional, ApiProperty } from '@nestjs/swagger';

export class HandleRelations {
  @ApiPropertyOptional({ type: () => User })
  user?: User;

  @ApiPropertyOptional({ type: () => Organization })
  organization?: Organization;

  @ApiProperty({ isArray: true, type: () => ResumeLink })
  links: ResumeLink[];
}
