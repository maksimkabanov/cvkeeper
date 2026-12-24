import { ProfileVisibility } from '../client';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ProfileData {
  @ApiProperty({ type: String })
  id: string;

  @ApiProperty({ type: String })
  title: string;

  @ApiProperty({ type: String })
  project: string;

  @ApiProperty({ type: Object })
  content: object;

  @ApiProperty({ type: String })
  createdById: string;

  @ApiPropertyOptional({ type: String })
  organizationId?: string;

  @ApiPropertyOptional({ type: String })
  employeeId?: string;

  @ApiProperty({ enum: ProfileVisibility, enumName: 'ProfileVisibility' })
  visibility: ProfileVisibility = ProfileVisibility.INTERNAL;

  @ApiProperty({ type: Date })
  createdAt: Date;

  @ApiProperty({ type: Date })
  updatedAt: Date;
}
