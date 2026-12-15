import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsISO8601,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  ValidateIf,
  ValidateNested,
} from 'class-validator';

export const REPLACE_LIMITS = {
  /** The text to find and its replacement. */
  text: 200,
  /** Values one preview shows and one replacement changes. */
  changes: 500,
  /** Records one preview shows and one replacement changes. */
  profiles: 100,
  id: 50,
  path: 100,
} as const;

/** What to find and what to put in its place. */
export class ReplaceQueryDto {
  @ApiProperty({
    maxLength: REPLACE_LIMITS.text,
    example: 'Microfrontends',
    description: 'Text to find, taken literally',
  })
  @IsString()
  @Matches(/\S/, { message: 'find must not be blank' })
  @MaxLength(REPLACE_LIMITS.text)
  find: string;

  @ApiProperty({
    maxLength: REPLACE_LIMITS.text,
    example: 'Micro-Frontends',
    description: 'Text to put in its place; an empty one deletes the text',
  })
  @IsString()
  @MaxLength(REPLACE_LIMITS.text)
  replacement: string;

  @ApiPropertyOptional({
    default: false,
    description: 'Tell upper and lower case apart',
  })
  @IsOptional()
  @IsBoolean()
  matchCase?: boolean;

  @ApiPropertyOptional({
    default: true,
    description: 'Skip matches inside a longer word',
  })
  @IsOptional()
  @IsBoolean()
  wholeWords?: boolean;
}

export class ReplacePreviewDto extends ReplaceQueryDto {
  @ApiPropertyOptional({
    type: String,
    isArray: true,
    minItems: 1,
    maxItems: REPLACE_LIMITS.profiles,
    description: 'Records to search; omit to search all of the organization',
  })
  // Not IsOptional: it lets `null` through, which would search everything.
  @ValidateIf((_object, value) => value !== undefined)
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(REPLACE_LIMITS.profiles)
  @ArrayUnique()
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  @MaxLength(REPLACE_LIMITS.id, { each: true })
  profileIds?: string[];
}

export class ReplaceProfileDto {
  @ApiProperty({ maxLength: REPLACE_LIMITS.id })
  @IsString()
  @IsNotEmpty()
  @MaxLength(REPLACE_LIMITS.id)
  id: string;

  @ApiProperty({
    type: 'string',
    format: 'date-time',
    description:
      '`updatedAt` from the preview: a record changed since then gets 409',
  })
  @IsString()
  @IsISO8601({ strict: true })
  updatedAt: string;

  @ApiProperty({
    type: String,
    isArray: true,
    maxItems: REPLACE_LIMITS.changes,
    description: 'Paths from the preview of the values to change',
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(REPLACE_LIMITS.changes)
  @IsString({ each: true })
  @MaxLength(REPLACE_LIMITS.path, { each: true })
  paths: string[];
}

export class ReplaceTextDto extends ReplaceQueryDto {
  @ApiProperty({
    type: () => [ReplaceProfileDto],
    maxItems: REPLACE_LIMITS.profiles,
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(REPLACE_LIMITS.profiles)
  @ArrayUnique((profile: ReplaceProfileDto | null) => profile?.id)
  @ValidateNested({ each: true })
  @Type(() => ReplaceProfileDto)
  profiles: ReplaceProfileDto[];
}

export class TextSegmentDto {
  @ApiProperty() text: string;

  @ApiProperty({ description: 'Whether this piece is to be replaced' })
  match: boolean;
}

export class TextChangeDto {
  @ApiProperty({ example: 'work.0.highlights.2' })
  path: string;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Name of the list entry the value is in, e.g. the company',
  })
  entry: string | null;

  @ApiProperty({
    type: () => [TextSegmentDto],
    description: 'The current value, cut at the matches',
  })
  segments: TextSegmentDto[];

  @ApiProperty({
    enum: ['duplicate', 'empty'],
    nullable: true,
    description:
      'Why the value is removed instead of changed: its list already holds the new one, or nothing is left of it',
  })
  removal: 'duplicate' | 'empty' | null;

  @ApiProperty({
    description:
      'The new value breaks a limit of the document, e.g. it is too long, so it cannot be replaced',
  })
  invalid: boolean;
}

export class ProfileChangesDto {
  @ApiProperty() id: string;

  @ApiProperty() title: string;

  @ApiProperty({ type: 'string', format: 'date-time' })
  updatedAt: Date;

  @ApiProperty({ type: () => [TextChangeDto] })
  changes: TextChangeDto[];
}

export class ReplacePreviewResultDto {
  @ApiProperty({
    type: () => [ProfileChangesDto],
    description: 'Records with matches, newest first',
  })
  profiles: ProfileChangesDto[];

  @ApiProperty({
    description: 'There are more matches than one preview shows',
  })
  truncated: boolean;
}

export class ReplaceResultDto {
  @ApiProperty({ description: 'Records changed' })
  profiles: number;

  @ApiProperty({ description: 'Values changed' })
  changes: number;
}
