import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsEmail,
  IsEnum,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

import { AdminPageQueryDto } from '../admin/admin.dto';
import { NormalizeEmail } from '../email';
import { BusinessTask, PlanCode } from '../generated/client';
import { COMPANY_PLANS } from '../plans/plans';

const LINE_MAX = 200;
const COMMENT_MAX = 2000;
const COMPANY_PLAN_CODES = COMPANY_PLANS.map(({ plan }) => plan);

/** Postgres refuses the character with the code 0 in a text. */
const Clean = () =>
  Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.replaceAll('\0', '').trim() : value,
  );

export class AddBusinessRequestDto {
  @ApiProperty({ minLength: 1, maxLength: LINE_MAX })
  @Clean()
  @IsString()
  @MinLength(1)
  @MaxLength(LINE_MAX)
  name!: string;

  @ApiProperty({ maxLength: 254 })
  @NormalizeEmail()
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @ApiProperty({ minLength: 1, maxLength: LINE_MAX })
  @Clean()
  @IsString()
  @MinLength(1)
  @MaxLength(LINE_MAX)
  company!: string;

  @ApiPropertyOptional({ maxLength: LINE_MAX })
  @Clean()
  @IsOptional()
  @IsString()
  @MaxLength(LINE_MAX)
  website?: string;

  @ApiPropertyOptional({
    maxLength: LINE_MAX,
    description: 'What the person does in the company',
  })
  @Clean()
  @IsOptional()
  @IsString()
  @MaxLength(LINE_MAX)
  position?: string;

  @ApiPropertyOptional({
    enum: PlanCode,
    enumName: 'PlanCode',
    description:
      'A plan of a company, by the number of employees; omit for more than the largest takes',
  })
  @IsOptional()
  @IsIn(COMPANY_PLAN_CODES)
  plan?: PlanCode;

  @ApiPropertyOptional({
    enum: BusinessTask,
    enumName: 'BusinessTask',
    isArray: true,
    description: 'What cvkeeper is wanted for',
  })
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsEnum(BusinessTask, { each: true })
  tasks?: BusinessTask[];

  @ApiPropertyOptional({ maxLength: COMMENT_MAX })
  @Clean()
  @IsOptional()
  @IsString()
  @MaxLength(COMMENT_MAX)
  comment?: string;

  @ApiPropertyOptional({
    description: 'Cloudflare Turnstile token; required while the captcha is on',
  })
  @IsOptional()
  @IsString()
  @MaxLength(2048)
  captchaToken?: string;
}

export const BUSINESS_REQUEST_STATES = ['waiting', 'answered'] as const;

/** `?state=&limit=&cursor=` of the list for the admin. */
export class BusinessRequestsQueryDto extends AdminPageQueryDto {
  @ApiPropertyOptional({
    enum: BUSINESS_REQUEST_STATES,
    description: 'Omit for all of them',
  })
  @IsOptional()
  @IsIn(BUSINESS_REQUEST_STATES)
  state?: (typeof BUSINESS_REQUEST_STATES)[number];
}

export class MarkBusinessRequestDto {
  @ApiProperty({ description: 'false: it waits for an answer again' })
  @IsBoolean()
  answered!: boolean;
}

/** A request as the admin sees it. */
export class AdminBusinessRequestDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty()
  email!: string;

  @ApiProperty()
  company!: string;

  @ApiProperty({ type: String, nullable: true, description: 'As typed' })
  website!: string | null;

  @ApiProperty({ type: String, nullable: true })
  position!: string | null;

  @ApiProperty({
    enum: PlanCode,
    enumName: 'PlanCode',
    nullable: true,
    description: 'null: more employees than the largest plan takes',
  })
  plan!: PlanCode | null;

  @ApiProperty({
    type: Number,
    nullable: true,
    description:
      'A month in euro cents without VAT, as shown on the day of the request',
  })
  priceCents!: number | null;

  @ApiProperty({ enum: BusinessTask, enumName: 'BusinessTask', isArray: true })
  tasks!: BusinessTask[];

  @ApiProperty({ type: String, nullable: true })
  comment!: string | null;

  @ApiProperty({ description: 'Language of the page it was sent from' })
  language!: string;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty({ type: Date, nullable: true })
  answeredAt!: Date | null;
}

export class BusinessRequestsPageDto {
  @ApiProperty({ type: () => [AdminBusinessRequestDto] })
  items!: AdminBusinessRequestDto[];

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Pass as `cursor` for the next page; null on the last one',
  })
  nextCursor!: string | null;

  @ApiProperty({ description: 'Not answered yet, whatever the query asks for' })
  waiting!: number;
}
