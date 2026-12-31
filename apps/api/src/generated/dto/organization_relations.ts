import { User } from './user';
import { OrganizationManager } from './organization_manager';
import { Employee } from './employee';
import { ProfileData } from './profile_data';
import { Job } from './job';
import { OrganizationBrand } from './organization_brand';
import { ClientName } from './client_name';
import { Offer } from './offer';
import { ProfileDraft } from './profile_draft';
import { Photo } from './photo';
import { Handle } from './handle';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class OrganizationRelations {
  @ApiProperty({ isArray: true, type: () => User })
  users: User[];

  @ApiProperty({ isArray: true, type: () => OrganizationManager })
  managers: OrganizationManager[];

  @ApiProperty({ isArray: true, type: () => Employee })
  employees: Employee[];

  @ApiProperty({ isArray: true, type: () => ProfileData })
  profileData: ProfileData[];

  @ApiProperty({ isArray: true, type: () => Job })
  jobs: Job[];

  @ApiPropertyOptional({ type: () => OrganizationBrand })
  brand?: OrganizationBrand;

  @ApiProperty({ isArray: true, type: () => ClientName })
  clientNames: ClientName[];

  @ApiProperty({ isArray: true, type: () => Offer })
  offers: Offer[];

  @ApiProperty({ isArray: true, type: () => ProfileDraft })
  drafts: ProfileDraft[];

  @ApiProperty({ isArray: true, type: () => Photo })
  photos: Photo[];

  @ApiPropertyOptional({ type: () => Handle })
  handle?: Handle;
}
