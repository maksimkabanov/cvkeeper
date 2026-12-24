import { User } from './user';
import { ResumeLink } from './resume_link';
import { ProfileData } from './profile_data';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class JobRelations {
  @ApiProperty({ type: () => User })
  createdBy: User;

  @ApiPropertyOptional({ type: () => ResumeLink })
  link?: ResumeLink;

  @ApiPropertyOptional({ type: () => ProfileData })
  profile?: ProfileData;
}
