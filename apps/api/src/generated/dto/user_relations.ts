import { Organization } from './organization';
import { Employee } from './employee';
import { OrganizationManager } from './organization_manager';
import { ProfileData } from './profile_data';
import { Job } from './job';
import { UserPreferences } from './user_preferences';
import { ResumeLink } from './resume_link';
import { Offer } from './offer';
import { ProfileRevision } from './profile_revision';
import { Notification } from './notification';
import { PersonSkill } from './person_skill';
import { SkillGroup } from './skill_group';
import { Vacancy } from './vacancy';
import { Experience } from './experience';
import { Photo } from './photo';
import { Handle } from './handle';
import { ApiPropertyOptional, ApiProperty } from '@nestjs/swagger';

export class UserRelations {
  @ApiPropertyOptional({ type: () => Organization })
  organization?: Organization;

  @ApiPropertyOptional({ type: () => Employee })
  employee?: Employee;

  @ApiPropertyOptional({ type: () => OrganizationManager })
  manager?: OrganizationManager;

  @ApiProperty({ isArray: true, type: () => ProfileData })
  profileData: ProfileData[];

  @ApiProperty({ isArray: true, type: () => Job })
  jobs: Job[];

  @ApiPropertyOptional({ type: () => UserPreferences })
  preferences?: UserPreferences;

  @ApiProperty({ isArray: true, type: () => ResumeLink })
  resumeLinks: ResumeLink[];

  @ApiProperty({ isArray: true, type: () => Offer })
  offers: Offer[];

  @ApiProperty({ isArray: true, type: () => ProfileRevision })
  revisions: ProfileRevision[];

  @ApiProperty({ isArray: true, type: () => Notification })
  notifications: Notification[];

  @ApiProperty({ isArray: true, type: () => PersonSkill })
  skills: PersonSkill[];

  @ApiProperty({ isArray: true, type: () => SkillGroup })
  skillGroups: SkillGroup[];

  @ApiProperty({ isArray: true, type: () => Vacancy })
  vacancies: Vacancy[];

  @ApiPropertyOptional({ type: () => Experience })
  experience?: Experience;

  @ApiProperty({ isArray: true, type: () => Photo })
  photos: Photo[];

  @ApiPropertyOptional({ type: () => Handle })
  handle?: Handle;
}
