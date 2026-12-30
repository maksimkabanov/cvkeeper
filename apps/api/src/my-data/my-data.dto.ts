import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';
import { JsonResumeDto } from '../profile-data/dto/json-resume.dto';
import { ID_MAX_LENGTH } from '../profile-data/dto/profile-data.dto';

export class MyDataQueryDto {
  @ApiPropertyOptional({
    maxLength: ID_MAX_LENGTH,
    description: '`nextCursor` of the previous page; omit for the first page',
  })
  @IsOptional()
  @IsString()
  @MaxLength(ID_MAX_LENGTH)
  cursor?: string;
}

class MyDataPageDto {
  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Pass as `cursor` for the next page; null on the last one',
  })
  nextCursor: string | null;
}

class MyProfileDto {
  @ApiProperty() title: string;
  @ApiProperty() project: string;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt: Date;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt: Date;

  @ApiProperty({ type: () => JsonResumeDto })
  content: unknown;
}

export class MyProfilesDto extends MyDataPageDto {
  @ApiProperty({ type: () => [MyProfileDto] })
  items: MyProfileDto[];
}

class MyOfferedProfileDto {
  @ApiProperty() title: string;
  @ApiProperty() project: string;

  @ApiProperty({ description: 'Why the company refused it; may be empty' })
  comment: string;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt: Date;

  @ApiProperty({ type: () => JsonResumeDto })
  content: unknown;
}

export class MyOfferedProfilesDto extends MyDataPageDto {
  @ApiProperty({ type: () => [MyOfferedProfileDto] })
  items: MyOfferedProfileDto[];
}

class MyVacancyDto {
  @ApiProperty() title: string;
  @ApiProperty() company: string;
  @ApiProperty() text: string;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt: Date;
}

export class MyVacanciesDto extends MyDataPageDto {
  @ApiProperty({ type: () => [MyVacancyDto] })
  items: MyVacancyDto[];
}
