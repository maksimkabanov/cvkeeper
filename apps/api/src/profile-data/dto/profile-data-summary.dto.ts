import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { EmployeeAccess, ProfileVisibility } from '../../generated/client';
import { PageQueryDto } from '../../pagination/pagination';
import {
  PROFILE_GROUPS,
  PROFILE_SORTS,
  type ProfileGroup,
  type ProfileSort,
} from '../profile-order';
import {
  ID_MAX_LENGTH,
  PROFILE_DATA_TITLE_MAX_LENGTH,
} from './profile-data.dto';

/** List sections of a JSON Resume document whose items a summary counts. */
export const SUMMARY_SECTIONS = [
  'skills',
  'work',
  'projects',
  'education',
  'languages',
  'certificates',
  'awards',
  'volunteer',
  'publications',
  'interests',
  'references',
] as const;

/** Characters of `basics.summary` a list shows: enough for two lines. */
export const SUMMARY_TEXT_LENGTH = 200;

export class ProfileDataQueryDto extends PageQueryDto {
  @ApiPropertyOptional({
    maxLength: PROFILE_DATA_TITLE_MAX_LENGTH,
    description:
      'Only records whose title, project or name of the employee contains this text, case ignored',
  })
  @IsOptional()
  @IsString()
  @MaxLength(PROFILE_DATA_TITLE_MAX_LENGTH)
  q?: string;

  @ApiPropertyOptional({
    // No `default` here: the generated client would send it with every request
    enum: PROFILE_SORTS,
    description:
      'The order of the list, or within each group; updated_desc when not given. A cursor belongs to the sort and the group it was made with',
  })
  @IsOptional()
  @IsIn(PROFILE_SORTS)
  sort?: ProfileSort;

  @ApiPropertyOptional({
    enum: PROFILE_GROUPS,
    description:
      'Keeps records with the same project, basics.label, basics.name or name of the employee together, case and extra spaces ignored: groups by name, records without a value last. By project, the main records are a group of their own, before the others',
  })
  @IsOptional()
  @IsIn(PROFILE_GROUPS)
  group?: ProfileGroup;

  @ApiPropertyOptional({
    maxLength: ID_MAX_LENGTH,
    description: 'Only records of this employee of the company',
  })
  @IsOptional()
  @IsString()
  @MaxLength(ID_MAX_LENGTH)
  employeeId?: string;
}

/** Whose resume a record of a company is. */
export class ProfileEmployeeDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  fullName: string;
}

export class SectionCountsDto {
  @ApiProperty() skills: number;
  @ApiProperty() work: number;
  @ApiProperty({ description: 'Projects linked to no work entry' })
  projects: number;
  @ApiProperty() education: number;
  @ApiProperty() languages: number;
  @ApiProperty() certificates: number;
  @ApiProperty() awards: number;
  @ApiProperty() volunteer: number;
  @ApiProperty() publications: number;
  @ApiProperty() interests: number;
  @ApiProperty() references: number;
}

/** What a list shows of a profile data record, without its document. */
export class ProfileDataSummaryDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  title: string;

  @ApiProperty({
    description: 'The vacancy or project it is meant for; empty when none',
  })
  project: string;

  @ApiProperty({
    description:
      'A manager of the company marked it as main; always false for employees',
  })
  isMain: boolean;

  @ApiProperty({ type: 'string', format: 'date-time' })
  createdAt: Date;

  @ApiProperty({ type: 'string', format: 'date-time' })
  updatedAt: Date;

  @ApiProperty({
    type: () => ProfileEmployeeDto,
    nullable: true,
    description: 'Whose resume it is, in a company; null when nobody is chosen',
  })
  employee: ProfileEmployeeDto | null;

  @ApiProperty({
    enum: ProfileVisibility,
    enumName: 'ProfileVisibility',
    description: 'Whether that employee sees it',
  })
  visibility: ProfileVisibility;

  @ApiProperty({
    enum: EmployeeAccess,
    enumName: 'EmployeeAccess',
    description: 'What that employee may do with it while they see it',
  })
  employeeAccess: EmployeeAccess;

  @ApiProperty({
    description: 'The employee proposes changes that wait for a decision',
  })
  hasRevision: boolean;

  @ApiProperty({ type: String, nullable: true, description: 'basics.name' })
  name: string | null;

  @ApiProperty({ type: String, nullable: true, description: 'basics.label' })
  label: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    description:
      'Where to load basics.image from: its own http(s) URL, or for an uploaded photo the GET .../photo endpoint (versioned by updatedAt, so it can be cached)',
  })
  imageUrl: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    description: `The first ${SUMMARY_TEXT_LENGTH} characters of basics.summary; null when it is blank`,
  })
  summary: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Position of the first work entry',
  })
  workPosition: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Employer of the first work entry',
  })
  workName: string | null;

  @ApiProperty({
    type: () => SectionCountsDto,
    description:
      'No longer shown; kept for tabs still open on the previous release',
  })
  sectionCounts: SectionCountsDto;
}

export class ProfileDataPageDto {
  @ApiProperty({ type: () => [ProfileDataSummaryDto] })
  items: ProfileDataSummaryDto[];

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Pass as `cursor` for the next page; null on the last page',
  })
  nextCursor: string | null;
}
