import {
  ApiProperty,
  ApiPropertyOptional,
  OmitType,
  PartialType,
  PickType,
} from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayNotEmpty,
  IsArray,
  IsEmail,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { EMPLOYEE_STATUSES, type EmployeeStatus } from '../auth';
import { CHOSEN_PROFILES_MAX } from '../profile-data/dto/chosen-profiles.dto';
import { PageQueryDto } from '../pagination/pagination';
import { ID_MAX_LENGTH } from '../profile-data/dto/profile-data.dto';
import { COMPANY_PLANS, EMPLOYEE_TAILORINGS_MAX } from '../entitlements/plans';

export const EMPLOYEE_NAME_MAX_LENGTH = 200;
export const EMPLOYEE_EMAIL_MAX_LENGTH = 254;
/** As many as the largest company may have. */
export const EMPLOYEES_AT_ONCE_MAX = COMPANY_PLANS.COMPANY_300.employees;

const trimmed = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class CreateEmployeeDto {
  @ApiProperty({
    example: 'Ada Lovelace',
    maxLength: EMPLOYEE_NAME_MAX_LENGTH,
  })
  @Transform(trimmed)
  @IsString()
  @IsNotEmpty()
  @MaxLength(EMPLOYEE_NAME_MAX_LENGTH)
  fullName: string;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    maxLength: EMPLOYEE_EMAIL_MAX_LENGTH,
    description: 'The work email; null for none',
  })
  @Transform(trimmed)
  @IsOptional()
  @IsEmail()
  @MaxLength(EMPLOYEE_EMAIL_MAX_LENGTH)
  email?: string | null;
}

export class CreateEmployeesDto {
  @ApiProperty({
    type: () => [CreateEmployeeDto],
    minItems: 1,
    maxItems: EMPLOYEES_AT_ONCE_MAX,
  })
  @IsArray()
  @ArrayNotEmpty()
  @ArrayMaxSize(EMPLOYEES_AT_ONCE_MAX)
  @ValidateNested({ each: true })
  @Type(() => CreateEmployeeDto)
  employees: CreateEmployeeDto[];
}

export class AddedEmployeesDto {
  @ApiProperty({
    description: 'How many were added: the others have an email already known',
  })
  added: number;
}

/** Profiles of one person, who is an employee already or becomes one. */
export class PersonOfProfilesDto {
  @ApiProperty({
    type: [String],
    minItems: 1,
    maxItems: CHOSEN_PROFILES_MAX,
    description:
      'Those that are gone, or have an employee by now, are left out',
  })
  @IsArray()
  @ArrayNotEmpty()
  @ArrayMaxSize(CHOSEN_PROFILES_MAX)
  @IsString({ each: true })
  @MaxLength(ID_MAX_LENGTH, { each: true })
  profileIds: string[];

  @ApiPropertyOptional({
    maxLength: ID_MAX_LENGTH,
    description: 'An employee of the company; else `newEmployee` is needed',
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(ID_MAX_LENGTH)
  employeeId?: string;

  @ApiPropertyOptional({ type: () => CreateEmployeeDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => CreateEmployeeDto)
  newEmployee?: CreateEmployeeDto;
}

export class PeopleOfProfilesDto {
  @ApiProperty({
    type: () => [PersonOfProfilesDto],
    minItems: 1,
    maxItems: CHOSEN_PROFILES_MAX,
  })
  @IsArray()
  @ArrayNotEmpty()
  @ArrayMaxSize(CHOSEN_PROFILES_MAX)
  @ValidateNested({ each: true })
  @Type(() => PersonOfProfilesDto)
  people: PersonOfProfilesDto[];
}

export class AssignedProfileDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ description: 'Whose resume it is now' })
  employeeId: string;

  @ApiProperty({
    type: 'string',
    format: 'date-time',
    description:
      'Its version until now: who has this one open has missed nothing else',
  })
  before: Date;
}

export class AssignedProfilesDto {
  @ApiProperty({ description: 'How many employees were added' })
  added: number;

  @ApiProperty({
    type: 'string',
    format: 'date-time',
    description: 'The version of these profiles now',
  })
  updatedAt: Date;

  @ApiProperty({ type: () => [AssignedProfileDto] })
  profiles: AssignedProfileDto[];
}

export class ProfilesToGiveDto {
  @ApiProperty({
    type: [String],
    minItems: 1,
    maxItems: CHOSEN_PROFILES_MAX,
    description: 'Those that are gone, or have an employee, are left out',
  })
  @IsArray()
  @ArrayNotEmpty()
  @ArrayMaxSize(CHOSEN_PROFILES_MAX)
  @IsString({ each: true })
  @MaxLength(ID_MAX_LENGTH, { each: true })
  profileIds: string[];
}

export class ProfileWithoutEmployeeDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  title: string;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Whom the resume names',
  })
  name: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'As the resume has it: it may be no address at all',
  })
  email: string | null;
}

export class UpdateEmployeeDto extends PartialType(CreateEmployeeDto, {
  skipNullProperties: false,
}) {
  // Null would pass as "not given" and reach the database
  @ValidateIf((_object: object, value: unknown) => value !== undefined)
  declare fullName?: string;
}

export class EmployeeDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  fullName: string;

  @ApiProperty({ type: String, nullable: true })
  email: string | null;

  @ApiProperty({ type: 'string', format: 'date-time' })
  createdAt: Date;

  @ApiProperty({ description: 'How many profiles the company has of them' })
  profiles: number;

  @ApiProperty({
    description:
      'How often they have tailored at the cost of the company in their running period',
  })
  tailored: number;

  @ApiProperty({ description: 'Whether the company made an account for them' })
  hasAccount: boolean;

  @ApiProperty({
    description: 'Whether they work on the profiles of the company',
  })
  manages: boolean;

  @ApiProperty({
    enum: EMPLOYEE_STATUSES,
    description:
      'Of their account. For who is not the owner only `active` and `noAccount`',
  })
  status: EmployeeStatus;

  @ApiProperty({
    type: String,
    nullable: true,
    description:
      'The email of the open invitation or of the account. Only for the owner',
  })
  accountEmail: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    description:
      'The email of a stopped account: only this one can be invited back. Only for the owner',
  })
  fixedEmail: string | null;

  @ApiProperty({
    type: 'string',
    format: 'date-time',
    nullable: true,
    description:
      'Until when the invitation can be accepted. Only for the owner',
  })
  invitedUntil: Date | null;
}

export class EmployeeQueryDto extends PageQueryDto {
  @ApiPropertyOptional({
    maxLength: EMPLOYEE_EMAIL_MAX_LENGTH,
    description:
      'Only those whose name or email has every word of this text, in any order, case and accents ignored',
  })
  @IsOptional()
  @IsString()
  @MaxLength(EMPLOYEE_EMAIL_MAX_LENGTH)
  q?: string;

  @ApiPropertyOptional({ enum: EMPLOYEE_STATUSES })
  @IsOptional()
  @IsIn(EMPLOYEE_STATUSES)
  status?: EmployeeStatus;
}

export class AllEmployeesQueryDto extends PickType(EmployeeQueryDto, [
  'q',
  'status',
] as const) {}

export class AllEmployeesDto {
  @ApiProperty({ type: () => [EmployeeDto] })
  items: EmployeeDto[];
}

export class StatusCountDto {
  @ApiProperty({ enum: EMPLOYEE_STATUSES })
  status: EmployeeStatus;

  @ApiProperty()
  count: number;
}

export class EmployeeListDto {
  @ApiProperty({ type: () => [EmployeeDto] })
  items: EmployeeDto[];

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'The cursor of the next page; null on the last one',
  })
  nextCursor: string | null;

  @ApiProperty({
    description: 'How many employees the company has, whatever is searched for',
  })
  total: number;

  @ApiProperty({
    type: () => [StatusCountDto],
    description:
      'How many of all employees have each status, without the empty',
  })
  statuses: StatusCountDto[];

  @ApiProperty({ description: 'How many employees the company may have' })
  limit: number;
}

/** Somebody a resume or a list names; either may be missing. */
export class NamedPersonDto {
  @ApiPropertyOptional({ maxLength: EMPLOYEE_NAME_MAX_LENGTH })
  @IsOptional()
  @IsString()
  @MaxLength(EMPLOYEE_NAME_MAX_LENGTH)
  name?: string;

  @ApiPropertyOptional({
    maxLength: EMPLOYEE_EMAIL_MAX_LENGTH,
    description: 'As it stands there, so not always an address',
  })
  @IsOptional()
  @IsString()
  @MaxLength(EMPLOYEE_EMAIL_MAX_LENGTH)
  email?: string;
}

/** As many rows as an imported list may have. */
export const COMPARED_AT_ONCE_MAX = 1000;

export class ComparedPeopleDto {
  @ApiProperty({
    type: () => [NamedPersonDto],
    maxItems: COMPARED_AT_ONCE_MAX,
  })
  @IsArray()
  @ArrayMaxSize(COMPARED_AT_ONCE_MAX)
  @ValidateNested({ each: true })
  @Type(() => NamedPersonDto)
  people: NamedPersonDto[];

  @ApiProperty({
    type: [String],
    maxItems: COMPARED_AT_ONCE_MAX,
    description: 'Employees who are answered too, while they are there',
  })
  @IsArray()
  @ArrayMaxSize(COMPARED_AT_ONCE_MAX)
  @IsString({ each: true })
  @MaxLength(ID_MAX_LENGTH, { each: true })
  ids: string[];
}

export class AlikeEmployeesDto extends OmitType(EmployeeListDto, [
  'nextCursor',
  'statuses',
]) {}

/** Tailoring for employees, which the company pays for. */
export class SetEmployeeTailoringDto {
  @ApiProperty({
    minimum: 0,
    maximum: EMPLOYEE_TAILORINGS_MAX,
    description: 'How many resumes each employee may tailor in `days`; 0: none',
  })
  @IsInt()
  @Min(0)
  @Max(EMPLOYEE_TAILORINGS_MAX)
  perEmployee: number;
}

export class TailoringShareDto {
  @ApiProperty()
  limit: number;

  @ApiProperty()
  days: number;

  @ApiProperty()
  used: number;
}

export class EmployeeTailoringDto {
  @ApiProperty({
    description:
      'Whether the plan of the company includes it; the setting is kept without one',
  })
  available: boolean;

  @ApiProperty({ description: 'As set by the owner; 0 while it is off' })
  perEmployee: number;

  @ApiProperty({
    type: () => TailoringShareDto,
    description: 'What all employees together may use of the AI actions',
  })
  together: TailoringShareDto;
}
