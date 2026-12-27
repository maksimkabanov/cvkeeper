import { ApiProperty, ApiPropertyOptional, PickType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayUnique,
  IsArray,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

import { Feature } from '../../generated/client';
import { Account } from '../../generated/dto/account';
import { AccountPlanDto } from '../plans/account-plans.dto';

/** Items in a page when the client names no `limit`. */
export const ADMIN_PAGE_DEFAULT = 50;
/** Most items a client may ask for in one page. */
export const ADMIN_PAGE_MAX = 100;
/** Longest search text: more than any name or email needs. */
export const USERS_SEARCH_MAX_LENGTH = 200;
const CURSOR_MAX_LENGTH = 200;

/** `?limit=&cursor=` of a list for the admin. */
export class AdminPageQueryDto {
  @ApiPropertyOptional({
    minimum: 1,
    maximum: ADMIN_PAGE_MAX,
    default: ADMIN_PAGE_DEFAULT,
    description: 'Most items to return',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(ADMIN_PAGE_MAX)
  limit?: number;

  @ApiPropertyOptional({
    maxLength: CURSOR_MAX_LENGTH,
    description: '`nextCursor` of the previous page; omit for the first page',
  })
  @IsOptional()
  @IsString()
  @MaxLength(CURSOR_MAX_LENGTH)
  cursor?: string;
}

/** `?search=&limit=&cursor=` of the list of accounts. */
export class UsersQueryDto extends AdminPageQueryDto {
  @ApiPropertyOptional({
    maxLength: USERS_SEARCH_MAX_LENGTH,
    description: 'Part of the name or the email, in any case',
  })
  @IsOptional()
  @IsString()
  @MaxLength(USERS_SEARCH_MAX_LENGTH)
  search?: string;
}

/** The company an account belongs to. */
export class AdminUserCompanyDto {
  @ApiProperty()
  name!: string;

  @ApiProperty({ description: 'Only the owner is given a plan for it' })
  owner!: boolean;
}

/** What the admin sees of an account. */
export class AdminUserDto extends PickType(Account, [
  'id',
  'name',
  'email',
  'emailVerified',
  'createdAt',
  'sharingBlockedAt',
  'features',
] as const) {
  @ApiProperty({
    type: () => [AccountPlanDto],
    description:
      'The plans it has now, or its company when it owns one, the best first: that one counts, the next takes over when it ends. Empty: Free.',
  })
  plans!: AccountPlanDto[];

  @ApiPropertyOptional({
    type: () => AdminUserCompanyDto,
    nullable: true,
    description:
      'Absent for an individual; null when the api did not answer: `plans` may be of both kinds then',
  })
  company?: AdminUserCompanyDto | null;
}

/** Every rare tool the account is to have, in place of those it had. */
export class SetFeaturesDto {
  @ApiProperty({ enum: Feature, enumName: 'Feature', isArray: true })
  @IsArray()
  @ArrayUnique()
  @IsEnum(Feature, { each: true })
  features!: Feature[];
}

export class UsersPageDto {
  @ApiProperty({ type: () => [AdminUserDto] })
  items!: AdminUserDto[];

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Pass as `cursor` for the next page; null on the last one',
  })
  nextCursor!: string | null;

  @ApiProperty({
    type: Number,
    description: 'Accounts that match the search, on every page together',
  })
  total!: number;
}
