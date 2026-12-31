import { PHOTO_PATH_PATTERN } from '../../photos/photo-path';
import { applyDecorators } from '@nestjs/common';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsEmail,
  IsISO31661Alpha2,
  IsISO8601,
  IsObject,
  IsString,
  IsUrl,
  isURL,
  Matches,
  MaxLength,
  ValidateBy,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import type {
  Award,
  Basics,
  Certificate,
  Education,
  Interest,
  Language,
  Location,
  Meta,
  Profile,
  Project,
  Publication,
  Reference,
  ResumeSchema,
  Skill,
  Volunteer,
  Work,
} from '../../types/jsonResume';

/**
 * Request DTOs for a JSON Resume document (https://jsonresume.org/schema,
 * v1.0.0). Only the fields of the specification are accepted, plus three
 * fields of cvkeeper, which the spec allows as additional properties: the
 * links `work[].id` and `projects[].workId`, and `work[].keywords`, the
 * technologies used at a place of work. With the global `whitelist` +
 * `forbidNonWhitelisted` pipe any other field, at any depth, is rejected
 * with 400. Every field is optional, as in the spec, but when present it
 * must not be `null` and must fit the limits below.
 */
export const JSON_RESUME_LIMITS = {
  /** Names, titles, positions and other one-line values. */
  shortText: 200,
  /** One item of `keywords`, `courses` or `roles`. */
  tag: 100,
  /** One item of `highlights`. */
  highlight: 1000,
  /** `summary`, `description`, `reference`. */
  longText: 5000,
  address: 500,
  postalCode: 20,
  phone: 50,
  email: 254,
  url: 2048,
  /**
   * `basics.image` as a `data:` URL: about 220 KB of image. Clients shrink
   * photos before saving, so a typical one takes a fraction of this.
   */
  imageDataUrl: 300_000,
  version: 50,
  /** `work[].id` and `projects[].workId`. */
  linkId: 40,
  /** Entries of a top-level section such as `work` or `education`. */
  sectionItems: 50,
  profiles: 20,
  highlights: 30,
  tags: 50,
} as const;

const L = JSON_RESUME_LIMITS;

/** `YYYY-MM-DD`, `YYYY-MM` or `YYYY`: the `iso8601` definition of the spec. */
export const RESUME_DATE_PATTERN =
  /^([1-2][0-9]{3}-[0-1][0-9]-[0-3][0-9]|[1-2][0-9]{3}-[0-1][0-9]|[1-2][0-9]{3})$/;

/** Validates the field only when it is present; `null` is not allowed. */
const WhenPresent = () =>
  ValidateIf((_object: object, value: unknown) => value !== undefined);

const Text = (maxLength: number, description?: string) =>
  applyDecorators(
    ApiPropertyOptional({ type: String, maxLength, description }),
    WhenPresent(),
    IsString(),
    MaxLength(maxLength),
  );

const Url = (description?: string) =>
  applyDecorators(
    ApiPropertyOptional({
      type: String,
      format: 'uri',
      maxLength: L.url,
      description,
    }),
    WhenPresent(),
    IsString(),
    MaxLength(L.url),
    IsUrl({ protocols: ['http', 'https'], require_protocol: true }),
  );

const ResumeDate = (description?: string) =>
  applyDecorators(
    ApiPropertyOptional({
      type: String,
      pattern: RESUME_DATE_PATTERN.source,
      example: '2024-05',
      description,
    }),
    WhenPresent(),
    IsString(),
    Matches(RESUME_DATE_PATTERN, {
      message: '$property must be a date as YYYY-MM-DD, YYYY-MM or YYYY',
    }),
  );

/** A photo embedded as base64: PNG or JPEG only, as the spec says. */
export const IMAGE_DATA_URL_PATTERN =
  /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/;

/** An http(s) URL of an image, the address of an uploaded photo, or the image itself as a `data:` URL. */
export const isResumeImage = (value: unknown): boolean => {
  if (typeof value !== 'string') return false;
  if (value.startsWith('data:')) {
    return value.length <= L.imageDataUrl && IMAGE_DATA_URL_PATTERN.test(value);
  }
  if (PHOTO_PATH_PATTERN.test(value)) return true;
  return (
    value.length <= L.url &&
    isURL(value, { protocols: ['http', 'https'], require_protocol: true })
  );
};

const ResumeImage = (description: string) =>
  applyDecorators(
    ApiPropertyOptional({
      type: String,
      format: 'uri',
      maxLength: L.imageDataUrl,
      pattern: '^(https?://|/api/photos/|data:image/(png|jpeg);base64,)',
      description,
    }),
    WhenPresent(),
    IsString(),
    ValidateBy({
      name: 'isResumeImage',
      validator: {
        validate: isResumeImage,
        defaultMessage: () =>
          `$property must be an http(s) URL of at most ${L.url} characters, the address of an uploaded photo or a PNG/JPEG data URL of at most ${L.imageDataUrl} characters`,
      },
    }),
  );

/** `work[].id` and `projects[].workId`: letters, digits, `_` and `-`. */
export const LINK_ID_PATTERN = /^[A-Za-z0-9_-]+$/;

const LinkId = (description: string) =>
  applyDecorators(
    ApiPropertyOptional({
      type: String,
      maxLength: L.linkId,
      pattern: LINK_ID_PATTERN.source,
      description,
    }),
    WhenPresent(),
    IsString(),
    MaxLength(L.linkId),
    Matches(LINK_ID_PATTERN, {
      message: '$property may hold only letters, digits, _ and -',
    }),
  );

/** Ids of `work` that appear more than once. */
export function duplicateWorkIds(work: unknown): string[] {
  if (!Array.isArray(work)) return [];
  const seen = new Set<string>();
  const duplicates = new Set<string>();
  for (const item of work as unknown[]) {
    const id = (item as { id?: unknown } | null)?.id;
    if (typeof id !== 'string') continue;
    if (seen.has(id)) duplicates.add(id);
    seen.add(id);
  }
  return [...duplicates];
}

/** `workId`s of `projects` that name no item of `work`. */
export function danglingWorkIds(projects: unknown, work: unknown): string[] {
  if (!Array.isArray(projects)) return [];
  const ids = new Set(
    Array.isArray(work)
      ? (work as unknown[])
          .map((item) => (item as { id?: unknown } | null)?.id)
          .filter((id): id is string => typeof id === 'string')
      : [],
  );
  const dangling = (projects as unknown[])
    .map((item) => (item as { workId?: unknown } | null)?.workId)
    .filter((id): id is string => typeof id === 'string' && !ids.has(id));
  return [...new Set(dangling)];
}

const UniqueWorkIds = () =>
  ValidateBy({
    name: 'uniqueWorkIds',
    validator: {
      validate: (work: unknown) => duplicateWorkIds(work).length === 0,
      defaultMessage: (args) =>
        `$property has duplicate ids: ${duplicateWorkIds(args?.value).join(', ')}`,
    },
  });

const KnownWorkIds = () =>
  ValidateBy({
    name: 'knownWorkIds',
    validator: {
      validate: (projects: unknown, args) =>
        danglingWorkIds(projects, (args?.object as { work?: unknown }).work)
          .length === 0,
      defaultMessage: (args) =>
        `$property refer to missing work ids: ${danglingWorkIds(
          args?.value,
          (args?.object as { work?: unknown }).work,
        ).join(', ')}`,
    },
  });

const TextList = (maxItems: number, maxLength: number, description?: string) =>
  applyDecorators(
    ApiPropertyOptional({
      type: String,
      isArray: true,
      maxItems,
      maxLength,
      description,
    }),
    WhenPresent(),
    IsArray(),
    ArrayMaxSize(maxItems),
    IsString({ each: true }),
    MaxLength(maxLength, { each: true }),
  );

const NestedObject = (type: () => new () => object) =>
  applyDecorators(
    // `nestjs/swagger` recognizes a lazy type only by the function name `type`.
    ApiPropertyOptional({ type: () => type() }),
    WhenPresent(),
    IsObject(),
    ValidateNested(),
    Type(type),
  );

const NestedList = (type: () => new () => object, maxItems: number) =>
  applyDecorators(
    ApiPropertyOptional({ type: () => type(), isArray: true, maxItems }),
    WhenPresent(),
    IsArray(),
    ArrayMaxSize(maxItems),
    IsObject({ each: true }),
    ValidateNested({ each: true }),
    Type(type),
  );

export class JsonResumeLocationDto implements Location {
  @Text(L.address, 'Street address, may span several lines')
  address?: string;

  @Text(L.postalCode)
  postalCode?: string;

  @Text(L.shortText)
  city?: string;

  @ApiPropertyOptional({
    type: String,
    description: 'ISO 3166-1 alpha-2 code, e.g. US, ES',
    example: 'US',
  })
  @WhenPresent()
  @IsString()
  @IsISO31661Alpha2()
  countryCode?: string;

  @Text(L.shortText, 'State, province or region')
  region?: string;
}

export class JsonResumeProfileDto implements Profile {
  @Text(L.shortText, 'e.g. Twitter, GitHub')
  network?: string;

  @Text(L.shortText)
  username?: string;

  @Url()
  url?: string;
}

export class JsonResumeBasicsDto implements Basics {
  @Text(L.shortText)
  name?: string;

  @Text(L.shortText, 'e.g. Web Developer')
  label?: string;

  @ResumeImage(
    'Photo: the address of one uploaded to /api/photos, an http(s) URL of a JPEG or PNG image, or the image itself as a base64 data URL',
  )
  image?: string;

  @ApiPropertyOptional({ type: String, format: 'email', maxLength: L.email })
  @WhenPresent()
  @IsString()
  @MaxLength(L.email)
  @IsEmail()
  email?: string;

  @Text(L.phone)
  phone?: string;

  @Url('Personal website or blog')
  url?: string;

  @Text(L.longText)
  summary?: string;

  @NestedObject(() => JsonResumeLocationDto)
  location?: JsonResumeLocationDto;

  @NestedList(() => JsonResumeProfileDto, L.profiles)
  profiles?: JsonResumeProfileDto[];
}

export class JsonResumeWorkDto implements Work {
  @LinkId(
    'cvkeeper extension: id of this entry, unique in the document; projects refer to it by workId',
  )
  id?: string;

  @Text(L.shortText, 'Company name')
  name?: string;

  @Text(L.shortText)
  location?: string;

  @Text(L.longText)
  description?: string;

  @Text(L.shortText)
  position?: string;

  @Url()
  url?: string;

  @ResumeDate()
  startDate?: string;

  @ResumeDate()
  endDate?: string;

  @Text(L.longText)
  summary?: string;

  @TextList(L.highlights, L.highlight)
  highlights?: string[];

  @TextList(
    L.tags,
    L.tag,
    'cvkeeper extension: technologies used at this place of work, e.g. React, TypeScript',
  )
  keywords?: string[];
}

export class JsonResumeVolunteerDto implements Volunteer {
  @Text(L.shortText)
  organization?: string;

  @Text(L.shortText)
  position?: string;

  @Url()
  url?: string;

  @ResumeDate()
  startDate?: string;

  @ResumeDate()
  endDate?: string;

  @Text(L.longText)
  summary?: string;

  @TextList(L.highlights, L.highlight)
  highlights?: string[];
}

export class JsonResumeEducationDto implements Education {
  @Text(L.shortText)
  institution?: string;

  @Url()
  url?: string;

  @Text(L.shortText, 'e.g. Arts, Computer Science')
  area?: string;

  @Text(L.shortText, 'e.g. Bachelor')
  studyType?: string;

  @ResumeDate()
  startDate?: string;

  @ResumeDate()
  endDate?: string;

  @Text(L.shortText, 'Grade point average, e.g. 3.67/4.0')
  score?: string;

  @TextList(L.tags, L.tag)
  courses?: string[];
}

export class JsonResumeAwardDto implements Award {
  @Text(L.shortText)
  title?: string;

  @ResumeDate()
  date?: string;

  @Text(L.shortText)
  awarder?: string;

  @Text(L.longText)
  summary?: string;
}

export class JsonResumeCertificateDto implements Certificate {
  @Text(L.shortText)
  name?: string;

  @ResumeDate()
  date?: string;

  @Url()
  url?: string;

  @Text(L.shortText)
  issuer?: string;
}

export class JsonResumePublicationDto implements Publication {
  @Text(L.shortText)
  name?: string;

  @Text(L.shortText)
  publisher?: string;

  @ResumeDate()
  releaseDate?: string;

  @Url()
  url?: string;

  @Text(L.longText)
  summary?: string;
}

export class JsonResumeSkillDto implements Skill {
  @Text(L.shortText, 'e.g. Web Development')
  name?: string;

  @Text(L.shortText, 'e.g. Master')
  level?: string;

  @TextList(L.tags, L.tag)
  keywords?: string[];
}

export class JsonResumeLanguageDto implements Language {
  @Text(L.shortText, 'e.g. English, Spanish')
  language?: string;

  @Text(L.shortText, 'e.g. Fluent, Beginner')
  fluency?: string;
}

export class JsonResumeInterestDto implements Interest {
  @Text(L.shortText)
  name?: string;

  @TextList(L.tags, L.tag)
  keywords?: string[];
}

export class JsonResumeReferenceDto implements Reference {
  @Text(L.shortText)
  name?: string;

  @Text(L.longText)
  reference?: string;
}

export class JsonResumeProjectDto implements Project {
  @Text(L.shortText)
  name?: string;

  @Text(L.longText)
  description?: string;

  @TextList(L.highlights, L.highlight)
  highlights?: string[];

  @TextList(L.tags, L.tag)
  keywords?: string[];

  @ResumeDate()
  startDate?: string;

  @ResumeDate()
  endDate?: string;

  @Url()
  url?: string;

  @TextList(L.tags, L.tag)
  roles?: string[];

  @Text(L.shortText, 'Relevant company or entity affiliation')
  entity?: string;

  @Text(L.shortText, 'e.g. volunteering, presentation, talk, application')
  type?: string;

  @LinkId('cvkeeper extension: id of the work entry this project was done at')
  workId?: string;
}

export class JsonResumeMetaDto implements Meta {
  @Url('URL (as per RFC 3986) to latest version of this document')
  canonical?: string;

  @Text(L.version, 'A version field which follows semver, e.g. v1.0.0')
  version?: string;

  @ApiPropertyOptional({
    type: String,
    description: 'Last modification time, ISO 8601',
    example: '2024-05-12T10:00:00',
  })
  @WhenPresent()
  @IsString()
  @IsISO8601()
  lastModified?: string;
}

export class JsonResumeDto implements ResumeSchema {
  @Url('Link to the version of the schema that can validate the resume')
  $schema?: string;

  @NestedObject(() => JsonResumeBasicsDto)
  basics?: JsonResumeBasicsDto;

  @NestedList(() => JsonResumeWorkDto, L.sectionItems)
  @UniqueWorkIds()
  work?: JsonResumeWorkDto[];

  @NestedList(() => JsonResumeVolunteerDto, L.sectionItems)
  volunteer?: JsonResumeVolunteerDto[];

  @NestedList(() => JsonResumeEducationDto, L.sectionItems)
  education?: JsonResumeEducationDto[];

  @NestedList(() => JsonResumeAwardDto, L.sectionItems)
  awards?: JsonResumeAwardDto[];

  @NestedList(() => JsonResumeCertificateDto, L.sectionItems)
  certificates?: JsonResumeCertificateDto[];

  @NestedList(() => JsonResumePublicationDto, L.sectionItems)
  publications?: JsonResumePublicationDto[];

  @NestedList(() => JsonResumeSkillDto, L.sectionItems)
  skills?: JsonResumeSkillDto[];

  @NestedList(() => JsonResumeLanguageDto, L.sectionItems)
  languages?: JsonResumeLanguageDto[];

  @NestedList(() => JsonResumeInterestDto, L.sectionItems)
  interests?: JsonResumeInterestDto[];

  @NestedList(() => JsonResumeReferenceDto, L.sectionItems)
  references?: JsonResumeReferenceDto[];

  @NestedList(() => JsonResumeProjectDto, L.sectionItems)
  @KnownWorkIds()
  projects?: JsonResumeProjectDto[];

  @NestedObject(() => JsonResumeMetaDto)
  meta?: JsonResumeMetaDto;
}
