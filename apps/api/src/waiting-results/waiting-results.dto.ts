import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ArrayMaxSize, IsArray, IsString, MaxLength } from 'class-validator';
import { JobStatus } from '../generated/client';
import { ID_MAX_LENGTH } from '../profile-data/dto/profile-data.dto';

/** Requests for edits named at once: more than a manager may send at once. */
export const TAILORINGS_SHOWN = 30;

export class WaitingJobDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ enum: JobStatus })
  status: JobStatus;
}

export class WaitingProfileDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  title: string;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'The name of the employee of a company it belongs to',
  })
  employee: string | null;
}

export class WaitingTailoringDto extends WaitingJobDto {
  @ApiProperty({ type: () => WaitingProfileDto })
  profile: WaitingProfileDto;
}

export class WaitingUploadsDto {
  @ApiProperty({ description: 'Files that are not read yet' })
  reading: number;

  @ApiProperty({ description: 'Files that wait for a decision' })
  ready: number;

  @ApiProperty({ description: 'Files that could not be read' })
  failed: number;
}

export class WaitingResultsDto {
  @ApiPropertyOptional({
    type: () => WaitingJobDto,
    description: 'The file of the user that is read, or waits to be saved',
  })
  import?: WaitingJobDto;

  @ApiPropertyOptional({
    type: () => WaitingJobDto,
    description:
      'What of the history suits a vacancy: the last request, unless the user has seen how it ended',
  })
  pick?: WaitingJobDto;

  @ApiProperty({
    type: () => [WaitingTailoringDto],
    description:
      'Requests for edits that go on, or whose end the user has not seen yet, newest first',
  })
  tailorings: WaitingTailoringDto[];

  @ApiPropertyOptional({
    type: () => [WaitingTailoringDto],
    description: 'The same for cover letters; left out when there are none',
  })
  letters?: WaitingTailoringDto[];

  @ApiPropertyOptional({
    type: () => WaitingUploadsDto,
    description: 'The uploaded resume files of the company of a manager',
  })
  uploads?: WaitingUploadsDto;
}

export class SeenResultsDto {
  @ApiProperty({ type: [String], maxItems: TAILORINGS_SHOWN })
  @IsArray()
  @ArrayMaxSize(TAILORINGS_SHOWN)
  @IsString({ each: true })
  @MaxLength(ID_MAX_LENGTH, { each: true })
  ids: string[];
}
