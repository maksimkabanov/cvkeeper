import { ApiProperty, ApiPropertyOptional, PickType } from '@nestjs/swagger';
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
  ProfileEmployeeDto,
} from './profile-data.dto';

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

  @ApiPropertyOptional({
    enum: ['true'],
    description: 'Only records with changes that wait for a decision',
  })
  @IsOptional()
  @IsIn(['true'])
  hasRevision?: 'true';

  @ApiPropertyOptional({
    enum: ['true'],
    description:
      'Only records the user may tailor to a vacancy: an employee, those they may propose changes of',
  })
  @IsOptional()
  @IsIn(['true'])
  tailorable?: 'true';
}

/** Room for the longest text a list is grouped by. */
const GROUP_KEY_MAX_LENGTH = 1000;

export class ProfileIdsQueryDto extends PickType(ProfileDataQueryDto, [
  'q',
  'sort',
  'group',
  'employeeId',
] as const) {
  @ApiPropertyOptional({
    maxLength: GROUP_KEY_MAX_LENGTH,
    description:
      'Only records of this group of `group`: its value in lower case without extra spaces, empty for those without one, a space for the main records',
  })
  @IsOptional()
  @IsString()
  @MaxLength(GROUP_KEY_MAX_LENGTH)
  groupKey?: string;
}

export class ProfileIdDto {
  @ApiProperty()
  id: string;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Whose resume it is, in a company',
  })
  employeeId: string | null;
}

export class ProfileIdsDto {
  @ApiProperty({ type: () => [ProfileIdDto] })
  items: ProfileIdDto[];
}

export class FreeTitleQueryDto {
  @ApiProperty({ maxLength: PROFILE_DATA_TITLE_MAX_LENGTH })
  @IsString()
  @MaxLength(PROFILE_DATA_TITLE_MAX_LENGTH)
  title: string;

  @ApiPropertyOptional({
    maxLength: ID_MAX_LENGTH,
    description: 'Whose resume it will be; left out when of nobody',
  })
  @IsOptional()
  @IsString()
  @MaxLength(ID_MAX_LENGTH)
  employeeId?: string;
}

export class FreeTitleDto {
  @ApiProperty({
    description:
      'The title, or with the first number from 2 that no record of the same employee has: `CV 2`',
  })
  title: string;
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

  @ApiProperty({
    description:
      'It has links, of any manager in a company; always false for employees',
  })
  isShared: boolean;

  @ApiProperty({
    description:
      'Edits for a vacancy the user asked for are ready, and the user has not seen them',
  })
  editsReady: boolean;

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
