import { ProfileData } from './profile_data';
import { ApiProperty } from '@nestjs/swagger';

export class SearchedProfileRelations {
  @ApiProperty({ type: () => ProfileData })
  profileData: ProfileData;
}
