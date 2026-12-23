import { User } from './user';
import { ProfileData } from './profile_data';
import { PageTicket } from './page_ticket';
import { ApiProperty } from '@nestjs/swagger';

export class ResumeLinkRelations {
  @ApiProperty({ type: () => User })
  createdBy: User;

  @ApiProperty({ type: () => ProfileData })
  profileData: ProfileData;

  @ApiProperty({ isArray: true, type: () => PageTicket })
  tickets: PageTicket[];
}
