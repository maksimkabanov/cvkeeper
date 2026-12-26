import { User } from './user';
import { ProfileData } from './profile_data';
import { ProfileDraft } from './profile_draft';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class NotificationRelations {
  @ApiProperty({ type: () => User })
  user: User;

  @ApiPropertyOptional({ type: () => ProfileData })
  profileData?: ProfileData;

  @ApiPropertyOptional({ type: () => ProfileDraft })
  draft?: ProfileDraft;
}
