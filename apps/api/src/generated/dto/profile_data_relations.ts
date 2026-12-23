import { User } from './user';
import { ResumeLink } from './resume_link';
import { ApiProperty } from '@nestjs/swagger';

export class ProfileDataRelations {
  @ApiProperty({ type: () => User })
  createdBy: User;

  @ApiProperty({ isArray: true, type: () => ResumeLink })
  links: ResumeLink[];
}
