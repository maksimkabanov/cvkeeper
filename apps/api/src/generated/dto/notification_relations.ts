import { User } from './user';
import { ProfileData } from './profile_data';
import { ApiProperty } from '@nestjs/swagger';

export class NotificationRelations {
  @ApiProperty({ type: () => User })
  user: User;

  @ApiProperty({ type: () => ProfileData })
  profileData: ProfileData;
}
