import { ResumeLink } from './resume_link';
import { OfferPerson } from './offer_person';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class PageTicketRelations {
  @ApiPropertyOptional({ type: () => ResumeLink })
  link?: ResumeLink;

  @ApiPropertyOptional({ type: () => OfferPerson })
  offerPerson?: OfferPerson;
}
