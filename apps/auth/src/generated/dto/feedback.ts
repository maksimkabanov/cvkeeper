import { FeedbackType } from '../client';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class Feedback {
  @ApiProperty({ type: String })
  id: string;

  @ApiProperty({ type: String })
  userId: string;

  @ApiProperty({ enum: FeedbackType, enumName: 'FeedbackType' })
  type: FeedbackType;

  @ApiPropertyOptional({ type: String })
  text?: string;

  @ApiProperty({ type: String })
  page: string;

  @ApiProperty({ type: String })
  language: string;

  @ApiProperty({ type: String })
  browser: string;

  @ApiProperty({ type: String })
  viewport: string;

  @ApiProperty({ type: String })
  version: string;

  @ApiProperty({ type: Date })
  createdAt: Date;

  @ApiPropertyOptional({ type: Date })
  fixedAt?: Date;
}
