import { Organization } from './organization';
import { User } from './user';
import { OfferPerson } from './offer_person';
import { ApiProperty } from '@nestjs/swagger';

export class OfferRelations {
  @ApiProperty({ type: () => Organization })
  organization: Organization;

  @ApiProperty({ type: () => User })
  createdBy: User;

  @ApiProperty({ isArray: true, type: () => OfferPerson })
  people: OfferPerson[];
}
