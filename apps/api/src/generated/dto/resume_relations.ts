import { Organization } from './organization';
import { ProfileData } from './profile_data';
import { ApiPropertyOptional, ApiProperty } from '@nestjs/swagger';

export class ResumeRelations {
  @ApiPropertyOptional({ type: () => Organization })
  organization?: Organization;

  @ApiProperty({ type: () => ProfileData })
  profileData: ProfileData;
}
