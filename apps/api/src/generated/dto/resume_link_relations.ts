import { User } from './user';
import { ProfileData } from './profile_data';
import { ApiProperty } from '@nestjs/swagger';

export class ResumeLinkRelations {
  @ApiProperty({ type: () => User })
  createdBy: User;

  @ApiProperty({ type: () => ProfileData })
  profileData: ProfileData;
}
