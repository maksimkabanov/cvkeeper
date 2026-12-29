import { User } from './user';
import { Organization } from './organization';
import { Employee } from './employee';
import { ResumeLink } from './resume_link';
import { Job } from './job';
import { OfferPerson } from './offer_person';
import { ProfileRevision } from './profile_revision';
import { Notification } from './notification';
import { SearchedProfile } from './searched_profile';
import { ProfileDraft } from './profile_draft';
import { VacancyProfile } from './vacancy_profile';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ProfileDataRelations {
  @ApiProperty({ type: () => User })
  createdBy: User;

  @ApiPropertyOptional({ type: () => Organization })
  organization?: Organization;

  @ApiPropertyOptional({ type: () => Employee })
  employee?: Employee;

  @ApiProperty({ isArray: true, type: () => ResumeLink })
  links: ResumeLink[];

  @ApiProperty({ isArray: true, type: () => Job })
  jobs: Job[];

  @ApiProperty({ isArray: true, type: () => OfferPerson })
  offered: OfferPerson[];

  @ApiPropertyOptional({ type: () => ProfileRevision })
  revision?: ProfileRevision;

  @ApiProperty({ isArray: true, type: () => Notification })
  notifications: Notification[];

  @ApiPropertyOptional({ type: () => SearchedProfile })
  searched?: SearchedProfile;

  @ApiProperty({ isArray: true, type: () => ProfileDraft })
  basedDrafts: ProfileDraft[];

  @ApiProperty({ isArray: true, type: () => VacancyProfile })
  vacancies: VacancyProfile[];
}
