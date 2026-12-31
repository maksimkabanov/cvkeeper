import { User } from './user';
import { ProfileData } from './profile_data';
import { Handle } from './handle';
import { PageTicket } from './page_ticket';
import { Job } from './job';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ResumeLinkRelations {
  @ApiProperty({ type: () => User })
  createdBy: User;

  @ApiProperty({ type: () => ProfileData })
  profileData: ProfileData;

  @ApiPropertyOptional({ type: () => Handle })
  handle?: Handle;

  @ApiProperty({ isArray: true, type: () => PageTicket })
  tickets: PageTicket[];

  @ApiProperty({ isArray: true, type: () => Job })
  jobs: Job[];
}
