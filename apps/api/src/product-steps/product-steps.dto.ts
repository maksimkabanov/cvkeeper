import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsDate,
  IsISO8601,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';

export class SiteCountsQueryDto {
  /** The first day to count, `2026-12-24`. */
  @IsISO8601({ strict: true })
  from!: string;
}

export class AccountOfGroupDto {
  /** What the answer is added up by. */
  @IsString()
  group!: string;

  @IsString()
  id!: string;

  /** Under which its uses are counted (`UsageCounter.userId`), maybe with those of a deleted account of the same email. */
  @IsString()
  limitsId!: string;

  @Type(() => Date)
  @IsDate()
  createdAt!: Date;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  deletedAt?: Date | null;

  /** The auth service knows already that it came back. */
  @IsBoolean()
  returned!: boolean;
}

export class AccountsQueryDto {
  @IsArray()
  @ArrayMaxSize(2000)
  @ValidateNested({ each: true })
  @Type(() => AccountOfGroupDto)
  accounts!: AccountOfGroupDto[];
}

export class StepsOfGroupDto {
  group!: string;
  profiles!: number;
  imports!: number;
  prints!: number;
  returned!: number;
}
