import { ApiProperty } from '@nestjs/swagger';
import { IsString, Matches, MaxLength } from 'class-validator';
import {
  IMAGE_DATA_URL_PATTERN,
  JSON_RESUME_LIMITS,
} from '../profile-data/dto/json-resume.dto';

export class AddPhotoDto {
  @ApiProperty({
    maxLength: JSON_RESUME_LIMITS.imageDataUrl,
    description: 'A PNG or JPEG image as a base64 data URL',
  })
  @IsString()
  @MaxLength(JSON_RESUME_LIMITS.imageDataUrl)
  @Matches(IMAGE_DATA_URL_PATTERN)
  image: string;
}

export class PhotoAddressDto {
  @ApiProperty({
    example: '/api/photos/0b1f5c52-3c0e-4c39-9a4e-0d8b6a1f7a11',
    description: 'To be stored in `basics.image` of a resume',
  })
  url: string;
}
