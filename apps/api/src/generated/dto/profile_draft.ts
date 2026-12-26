import { DraftStatus } from '../client';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ProfileDraft {
  @ApiProperty({ type: String })
  id: string;

  @ApiProperty({ type: String })
  organizationId: string;

  @ApiProperty({ type: String })
  employeeId: string;

  @ApiProperty({ type: String })
  title: string;

  @ApiProperty({ type: String })
  project: string;

  @ApiProperty({ type: Object })
  content: object;

  @ApiProperty({ enum: DraftStatus, enumName: 'DraftStatus' })
  status: DraftStatus = DraftStatus.DRAFT;

  @ApiPropertyOptional({ type: String })
  reviewedById?: string;

  @ApiPropertyOptional({ type: Date })
  reviewedUntil?: Date;

  @ApiPropertyOptional({ type: String })
  basedOnId?: string;

  @ApiProperty({ type: String })
  comment: string;

  @ApiPropertyOptional({ type: Date })
  sentAt?: Date;

  @ApiProperty({ type: Date })
  createdAt: Date;

  @ApiProperty({ type: Date })
  updatedAt: Date;
}
