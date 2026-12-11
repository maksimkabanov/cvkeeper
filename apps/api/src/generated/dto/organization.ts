import { OrganizationType } from '../client';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class Organization {
  @ApiProperty({ type: String })
  id: string;

  @ApiProperty({ type: String })
  name: string;

  @ApiProperty({ enum: OrganizationType, enumName: 'OrganizationType' })
  type: OrganizationType;

  @ApiPropertyOptional({ type: String })
  personalOwnerId?: string;

  @ApiProperty({ type: Date })
  createdAt: Date;

  @ApiProperty({ type: Date })
  updatedAt: Date;
}
