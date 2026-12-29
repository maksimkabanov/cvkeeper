import { ApiProperty, ApiPropertyOptional, PickType } from '@nestjs/swagger';
import {
  ArrayUnique,
  IsArray,
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

import { Feature } from '../../generated/client';
import { Account } from '../../generated/dto/account';
import { AccountPlanDto } from '../plans/account-plans.dto';
import { PageQueryDto } from '../../pagination/pagination';

/** Longest search text: more than any name or email needs. */
export const USERS_SEARCH_MAX_LENGTH = 200;

/** `?search=&limit=&cursor=` of the list of accounts. */
export class UsersQueryDto extends PageQueryDto {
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
