import { ApiProperty, ApiPropertyOptional, PickType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { CreateEmployeeDto } from '../companies/employees.dto';
import { LimitReachedDto } from '../entitlements/limit-reached';
import { IsVersion } from '../profile-data/dto/is-version';
import {
  CreateProfileDataDto,
  ID_MAX_LENGTH,
} from '../profile-data/dto/profile-data.dto';
import { ParseJobDto } from '../resume-import/dto/resume-import.dto';

/** A file of the company, until a manager has made a profile of it or left it out. */
export class UploadDto extends PickType(ParseJobDto, [
  'id',
  'status',
  'fileName',
  'problem',
] as const) {
  @ApiProperty({ type: 'string', format: 'date-time' })
  createdAt: Date;

  @ApiPropertyOptional({
    type: 'string',
    format: 'date-time',
    description: 'When what was read from the file is deleted',
  })
  keptUntil?: Date;

  @ApiPropertyOptional({
    description: 'The name in the resume, once it is read; may be missing',
  })
  name?: string;

  @ApiPropertyOptional({ description: 'The email in the resume' })
  email?: string;

  @ApiPropertyOptional({ description: 'The job title in the resume' })
  label?: string;
}

export class UploadListDto {
  @ApiProperty({
    description:
      'False when reading PDF and DOCX files is switched off; JSON files still go',
  })
  readsPdf: boolean;

  @ApiProperty({ description: 'Largest PDF or DOCX file in bytes' })
  maxPdfBytes: number;

  @ApiProperty({ description: 'Largest JSON file in bytes' })
  maxJsonBytes: number;

  @ApiProperty({ description: 'How many files may wait here at a time' })
  maxFiles: number;

  @ApiProperty({
    description: 'PDF and DOCX files the company may read in a period',
  })
  limit: number;

  @ApiProperty({
    description: 'PDF and DOCX files the company may still read now',
  })
  remaining: number;

  @ApiPropertyOptional({
    type: () => LimitReachedDto,
    description:
      'The limit that would refuse a PDF or DOCX file now, if one would',
  })
  refusal?: LimitReachedDto;

  @ApiPropertyOptional({
    description: 'About how long until all the files are read, until they are',
  })
  secondsLeft?: number;

  @ApiProperty({
    type: () => [UploadDto],
    description: 'Of all managers of the company together, oldest first',
  })
  items: UploadDto[];
}

/** A profile to replace, as the manager has seen it. */
export class ReplacedProfileDto {
  @ApiProperty({ description: 'A profile of the employee' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(ID_MAX_LENGTH)
  id: string;

  @ApiProperty({ type: 'string', format: 'date-time' })
  @IsVersion()
  updatedAt: string;
}

/** What becomes of an upload: exactly one of `employeeId` and `newEmployee`. */
export class ConfirmUploadDto extends PickType(CreateProfileDataDto, [
  'title',
  'content',
  'visibility',
] as const) {
  @ApiPropertyOptional({ description: 'The employee whose resume it is' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(ID_MAX_LENGTH)
  employeeId?: string;

  @ApiPropertyOptional({
    type: () => CreateEmployeeDto,
    description: 'An employee to add together with the profile',
  })
  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => CreateEmployeeDto)
  newEmployee?: CreateEmployeeDto;

  @ApiPropertyOptional({
    type: () => ReplacedProfileDto,
    description:
      'A profile of `employeeId` that gets the document instead of a new one. Its title and visibility stay',
  })
  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => ReplacedProfileDto)
  replaces?: ReplacedProfileDto;
}

export class ConfirmedUploadDto {
  @ApiProperty()
  profileId: string;

  @ApiProperty()
  employeeId: string;
}
