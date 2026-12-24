import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

/** Browser apps that report their errors here. */
export const CLIENT_APPS = ['workplace'] as const;

/** Where in the app the error was caught. */
export const CLIENT_ERROR_OPERATIONS = [
  'render',
  'error',
  'unhandled-rejection',
  'print',
  'csp',
] as const;

export const CLIENT_ERROR_MAX_FRAMES = 50;
export const CLIENT_ERROR_MESSAGE_MAX_LENGTH = 500;

/** A path of the app's own bundle, without the site and the query. */
const BUNDLE_PATH = /^\/[\w/.-]{1,200}$/;
/** A name of a function as a stack shows it, minified or not. */
const FUNCTION_NAME = /^[\w$.<>/ []{0,120}$/;
/** A page as a pattern: ids are already `:id`. */
const ROUTE = /^\/[\w/:-]{0,120}$/;
const VERSION = /^[\w.+-]{1,40}$/;
const ERROR_TYPE = /^\w{1,60}$/;

export class ClientStackFrameDto {
  @ApiProperty({ example: '/workplace/assets/index-abc123.js' })
  @Matches(BUNDLE_PATH)
  filename: string;

  @ApiProperty({ example: 'ProfileEditor' })
  @IsString()
  @Matches(FUNCTION_NAME)
  function: string;

  @ApiProperty({ minimum: 0 })
  @IsInt()
  @Min(0)
  @Max(10_000_000)
  lineno: number;

  @ApiProperty({ minimum: 0 })
  @IsInt()
  @Min(0)
  @Max(10_000_000)
  colno: number;
}

/**
 * An unexpected error of a browser app. Only its kind, the calls and the page
 * are sent: the message is passed on only when it is known to hold no data of
 * a user (`@repo/error-reporting`).
 */
export class ClientErrorDto {
  @ApiProperty({ enum: CLIENT_APPS })
  @IsIn(CLIENT_APPS)
  app: (typeof CLIENT_APPS)[number];

  @ApiProperty({ example: 'TypeError', pattern: ERROR_TYPE.source })
  @Matches(ERROR_TYPE)
  type: string;

  @ApiProperty({ maxLength: CLIENT_ERROR_MESSAGE_MAX_LENGTH })
  @IsString()
  @MaxLength(CLIENT_ERROR_MESSAGE_MAX_LENGTH)
  message: string;

  @ApiProperty({
    type: () => [ClientStackFrameDto],
    maxItems: CLIENT_ERROR_MAX_FRAMES,
    description: 'Innermost call last',
  })
  @IsArray()
  @ArrayMaxSize(CLIENT_ERROR_MAX_FRAMES)
  @ValidateNested({ each: true })
  @Type(() => ClientStackFrameDto)
  frames: ClientStackFrameDto[];

  @ApiProperty({ enum: CLIENT_ERROR_OPERATIONS })
  @IsIn(CLIENT_ERROR_OPERATIONS)
  operation: (typeof CLIENT_ERROR_OPERATIONS)[number];

  @ApiPropertyOptional({ example: '/profiles/:id', pattern: ROUTE.source })
  @IsOptional()
  @Matches(ROUTE)
  route?: string;

  @ApiPropertyOptional({ example: '1.4.0', pattern: VERSION.source })
  @IsOptional()
  @Matches(VERSION)
  version?: string;
}
