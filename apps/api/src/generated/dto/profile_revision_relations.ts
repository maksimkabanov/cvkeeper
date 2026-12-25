import { ProfileData } from './profile_data';
import { User } from './user';
import { ApiProperty } from '@nestjs/swagger';

export class ProfileRevisionRelations {
  @ApiProperty({ type: () => ProfileData })
  profileData: ProfileData;

  @ApiProperty({ type: () => User })
  author: User;
}
