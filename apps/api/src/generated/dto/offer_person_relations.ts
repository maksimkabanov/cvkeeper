import { Offer } from './offer';
import { ProfileData } from './profile_data';
import { PageTicket } from './page_ticket';
import { Job } from './job';
import { ApiProperty } from '@nestjs/swagger';

export class OfferPersonRelations {
  @ApiProperty({ type: () => Offer })
  offer: Offer;

  @ApiProperty({ type: () => ProfileData })
  profileData: ProfileData;

  @ApiProperty({ isArray: true, type: () => PageTicket })
  tickets: PageTicket[];

  @ApiProperty({ isArray: true, type: () => Job })
  jobs: Job[];
}
