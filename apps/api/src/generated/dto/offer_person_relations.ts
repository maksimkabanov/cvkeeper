import { Offer } from './offer';
import { ProfileData } from './profile_data';
import { ApiProperty } from '@nestjs/swagger';

export class OfferPersonRelations {
  @ApiProperty({ type: () => Offer })
  offer: Offer;

  @ApiProperty({ type: () => ProfileData })
  profileData: ProfileData;
}
