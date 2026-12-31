import { LinkAccess } from '../client';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ResumeLink {
  @ApiProperty({ type: String })
  id: string;

  @ApiProperty({ type: String })
  code: string;

  @ApiPropertyOptional({ type: String })
  handleName?: string;

  @ApiPropertyOptional({ type: String })
  name?: string;

  @ApiProperty({ type: String })
  profileDataId: string;

  @ApiProperty({ isArray: true, type: String })
  hidden: string[];

  @ApiProperty({ type: Boolean })
  anonymous: boolean;

  @ApiProperty({ type: String })
  alias: string;

  @ApiProperty({ enum: LinkAccess, enumName: 'LinkAccess' })
  access: LinkAccess;

  @ApiProperty({ type: Boolean })
  followsProfile: boolean;

  @ApiProperty({ type: String })
  templateId: string;

  @ApiProperty({ type: Object })
  settings: object = {};

  @ApiProperty({ type: String })
  createdById: string;

  @ApiProperty({ type: Date })
  createdAt: Date;

  @ApiProperty({ type: Date })
  updatedAt: Date;
}
