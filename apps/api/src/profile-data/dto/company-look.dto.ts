import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsObject, ValidateIf, ValidateNested } from 'class-validator';
import { ResumeLookDto } from '../../resume-settings/resume-settings.dto';

export class CompanyLookDto {
  @ApiProperty({
    type: () => ResumeLookDto,
    nullable: true,
    description:
      'What a new profile of the company starts with; null while nothing is chosen',
  })
  @ValidateIf((_object, value) => value !== null)
  @IsObject()
  @ValidateNested()
  @Type(() => ResumeLookDto)
  look: ResumeLookDto | null;
}
