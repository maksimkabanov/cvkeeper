import { User } from './user';
import { Organization } from './organization';
import { ResumeLink } from './resume_link';
import { OfferPerson } from './offer_person';
import { ProfileData } from './profile_data';
import { Job } from './job';
import { Vacancy } from './vacancy';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class JobRelations {
  @ApiProperty({ type: () => User })
  createdBy: User;

  @ApiPropertyOptional({ type: () => Organization })
  organization?: Organization;

  @ApiPropertyOptional({ type: () => ResumeLink })
  link?: ResumeLink;

  @ApiPropertyOptional({ type: () => OfferPerson })
  offerPerson?: OfferPerson;

  @ApiPropertyOptional({ type: () => ProfileData })
  profile?: ProfileData;

  @ApiPropertyOptional({ type: () => Job })
  tailoring?: Job;

  @ApiPropertyOptional({ type: () => Job })
  wording?: Job;

  @ApiPropertyOptional({ type: () => Job })
  pick?: Job;

  @ApiProperty({ isArray: true, type: () => Job })
  pickedFor: Job[];

  @ApiPropertyOptional({ type: () => Vacancy })
  vacancy?: Vacancy;
}
