import { ApiProperty, ApiPropertyOptional, PickType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

import { User } from '../generated/dto/user';

/** Accounts in a page when the client names no `limit`. */
export const USERS_PAGE_DEFAULT = 50;
/** Most accounts a client may ask for in one page. */
export const USERS_PAGE_MAX = 100;
/** Longest search text: more than any name or email needs. */
export const USERS_SEARCH_MAX_LENGTH = 200;
const CURSOR_MAX_LENGTH = 200;

/** `?search=&limit=&cursor=` of the list of accounts. */
export class UsersQueryDto {
  @ApiPropertyOptional({
    maxLength: USERS_SEARCH_MAX_LENGTH,
    description: 'Part of the name or the email, in any case',
  })
  @IsOptional()
  @IsString()
  @MaxLength(USERS_SEARCH_MAX_LENGTH)
  search?: string;

  @ApiPropertyOptional({
    minimum: 1,
    maximum: USERS_PAGE_MAX,
    default: USERS_PAGE_DEFAULT,
    description: 'Most accounts to return',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(USERS_PAGE_MAX)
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

/** What the admin sees of an account. */
export class AdminUserDto extends PickType(User, [
  'id',
  'name',
  'email',
  'emailVerified',
  'createdAt',
] as const) {}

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
