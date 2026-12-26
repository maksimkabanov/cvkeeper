import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import {
  RESUME_LANGUAGES,
  type ResumeLanguage,
} from '../resume-settings/resume-settings.dto';

export const ALIAS_MAX_LENGTH = 60;

/**
 * Characters of the `data:` URL, so about 110 KB: it goes to the renderer with
 * the resume, within its limit of a body.
 */
export const LOGO_MAX_LENGTH = 150_000;
/** The renderer has the same rule. */
const LOGO = /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/;

const WEBSITE = /^(https?:\/\/)?[^\s/:]+\.[^\s:]+$/i;

export const Trimmed = () =>
  Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  );
const isFilled = (_object: object, value: unknown) => value !== '';

/** What stands above the resumes of a company. */
export class CompanyBrandDto {
  @ApiPropertyOptional({
    type: String,
    maxLength: LOGO_MAX_LENGTH,
    pattern: LOGO.source,
    description: 'PNG or JPEG as a `data:` URL; without it the name is shown',
  })
  @IsOptional()
  @MaxLength(LOGO_MAX_LENGTH)
  @Matches(LOGO)
  logo?: string;

  @ApiProperty({ maxLength: 200, description: 'May be empty' })
  @Trimmed()
  @ValidateIf(isFilled)
  @MaxLength(200)
  @Matches(WEBSITE)
  website: string;

  @ApiProperty({ maxLength: 254, description: 'May be empty' })
  @Trimmed()
  @ValidateIf(isFilled)
  @IsEmail()
  email: string;

  @ApiProperty({ maxLength: 50, description: 'May be empty' })
  @Trimmed()
  @IsString()
  @MaxLength(50)
  phone: string;

  @ApiPropertyOptional({
    description:
      'Above the resumes that name the person too, not only above the anonymous; stays as it is when left out',
  })
  @IsOptional()
  @IsBoolean()
  onNamedResumes?: boolean;
}

export class ClientNameDto {
  @ApiProperty({ example: 'First National Bank', maxLength: 200 })
  @Trimmed()
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  name: string;

  @ApiProperty({
    example: 'a large bank',
    maxLength: 100,
    description:
      'What readers see instead; empty while nobody has decided, and then the name is left out',
  })
  @Trimmed()
  @IsString()
  @MaxLength(100)
  shownAs: string;
}

export class ClientNamesDto {
  @ApiProperty({
    type: () => [ClientNameDto],
    description: 'Names to add or change; the others stay as they are',
  })
  @IsArray()
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => ClientNameDto)
  names: ClientNameDto[];
}

export class AnonymizeDto {
  @ApiProperty({
    type: 'object',
    additionalProperties: true,
    description: 'JSON Resume document, saved or not',
  })
  @IsObject()
  data: Record<string, unknown>;

  @ApiPropertyOptional({
    maxLength: ALIAS_MAX_LENGTH,
    description: 'Stands instead of the name; the initials when empty',
  })
  @IsOptional()
  @IsString()
  @MaxLength(ALIAS_MAX_LENGTH)
  alias?: string;

  @ApiPropertyOptional({ enum: RESUME_LANGUAGES })
  @IsOptional()
  @IsIn(RESUME_LANGUAGES)
  language?: ResumeLanguage;
}

/** The company as the renderer takes it. */
export class ResumeBrandDto {
  @ApiProperty()
  name: string;

  @ApiPropertyOptional()
  logo?: string;

  @ApiPropertyOptional()
  website?: string;

  @ApiPropertyOptional()
  email?: string;

  @ApiPropertyOptional()
  phone?: string;
}

export class NamedResumeBrandDto {
  @ApiPropertyOptional({
    type: () => ResumeBrandDto,
    description: 'Goes to the renderer as it is',
  })
  brand?: ResumeBrandDto;
}

/** `data` and `brand` go to the renderer as they are. */
export class AnonymousResumeDto {
  @ApiProperty({ type: 'object', additionalProperties: true })
  data: Record<string, unknown>;

  @ApiProperty({ type: () => ResumeBrandDto })
  brand: ResumeBrandDto;

  @ApiProperty({
    type: () => [ClientNameDto],
    description: 'Names of clients and employers found in the resume',
  })
  names: ClientNameDto[];
}
