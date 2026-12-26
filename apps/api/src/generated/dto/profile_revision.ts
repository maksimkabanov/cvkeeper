import { RevisionStatus } from '../client';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ProfileRevision {
  @ApiProperty({ type: String })
  id: string;

  @ApiProperty({ type: String })
  profileDataId: string;

  @ApiProperty({ type: String })
  authorUserId: string;

  @ApiProperty({ enum: RevisionStatus, enumName: 'RevisionStatus' })
  status: RevisionStatus = RevisionStatus.PENDING;

  @ApiProperty({ type: Date })
  baseUpdatedAt: Date;

  @ApiPropertyOptional({ type: Object })
  base?: object;

  @ApiPropertyOptional({ type: Object })
  content?: object;

  @ApiPropertyOptional({ type: String })
  reviewedById?: string;

  @ApiPropertyOptional({ type: Date })
  reviewedUntil?: Date;

  @ApiPropertyOptional({ type: String })
  decidedById?: string;

  @ApiPropertyOptional({ type: Date })
  decidedAt?: Date;

  @ApiProperty({ type: Date })
  createdAt: Date;

  @ApiProperty({ type: Date })
  updatedAt: Date;
}
