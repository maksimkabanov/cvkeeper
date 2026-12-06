import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsObject, IsOptional } from 'class-validator';
import type { ResumeSchema } from '../../types/jsonResume';

export class CreateProfileDataDto {
  @ApiProperty({
    description: 'Title of the profile data',
    example: 'Software Engineer Resume Data',
  })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({
    description: 'JSON content of profile data',
    example: { basics: { name: 'John Doe' } },
  })
  @IsObject()
  @IsNotEmpty()
  content: ResumeSchema;
}

export class UpdateProfileDataDto {
  @ApiPropertyOptional({
    description: 'Title of the profile data',
    example: 'Updated Resume Data',
  })
  @IsString()
  @IsOptional()
  title?: string;

  @ApiPropertyOptional({
    description: 'JSON content of profile data',
    example: { basics: { name: 'John Doe Jr.' } },
  })
  @IsObject()
  @IsOptional()
  content?: ResumeSchema;
}
