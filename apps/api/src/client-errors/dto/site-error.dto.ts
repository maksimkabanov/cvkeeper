import {
  ApiProperty,
  ApiPropertyOptional,
  OmitType,
  PickType,
} from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  Matches,
  IsOptional,
  ValidateNested,
} from 'class-validator';
import {
  CLIENT_ERROR_MAX_FRAMES,
  ClientErrorDto,
  ClientStackFrameDto,
} from './client-error.dto';

/** Where on the site the error was caught. */
export const SITE_ERROR_OPERATIONS = ['error', 'unhandled-rejection'] as const;

/** A file of the site's bundle: an inline script has the address of its page, which may be the key to a resume. */
const SITE_FILE = /^\/_next\/static\/[\w/.~-]{1,200}$/;
/** A page of the site; `/r/...` and `/o/...` only as a pattern. */
const SITE_ROUTE =
  /^\/(?:[ro]\/:code|:missing|(?![ro](?:\/|$))[a-z-]{1,30}(?:\/[a-z-]{1,30})?)?$/;
const SITE_VERSION = /^\d{1,8}$/;

export class SiteStackFrameDto extends OmitType(ClientStackFrameDto, [
  'filename',
]) {
  @ApiProperty({ example: '/_next/static/chunks/abc123.js' })
  @Matches(SITE_FILE)
  filename: string;
}

/** An unexpected error of a page of the site. Anyone can send one, so it may say less than `ClientErrorDto`. */
export class SiteErrorDto extends PickType(ClientErrorDto, [
  'type',
  'message',
]) {
  @ApiProperty({
    type: () => [SiteStackFrameDto],
    maxItems: CLIENT_ERROR_MAX_FRAMES,
    description: 'Innermost call last',
  })
  @IsArray()
  @ArrayMaxSize(CLIENT_ERROR_MAX_FRAMES)
  @ValidateNested({ each: true })
  @Type(() => SiteStackFrameDto)
  frames: SiteStackFrameDto[];

  @ApiProperty({ enum: SITE_ERROR_OPERATIONS })
  @IsIn(SITE_ERROR_OPERATIONS)
  operation: (typeof SITE_ERROR_OPERATIONS)[number];

  @ApiProperty({ example: '/r/:code', pattern: SITE_ROUTE.source })
  @Matches(SITE_ROUTE)
  route: string;

  @ApiPropertyOptional({ example: '531', pattern: SITE_VERSION.source })
  @IsOptional()
  @Matches(SITE_VERSION)
  version?: string;
}
