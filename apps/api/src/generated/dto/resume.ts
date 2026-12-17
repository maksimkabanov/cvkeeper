import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class Resume {
  @ApiProperty({ type: String })
  id: string;

  @ApiProperty({ type: String })
  title: string;

  @ApiProperty({ type: String })
  profileDataId: string;

  @ApiProperty({ type: String })
  templateId: string;

  @ApiProperty({ type: Object })
  settings: object = {};

  @ApiPropertyOptional({ type: String })
  orgId?: string;

  @ApiProperty({ type: String })
  createdById: string;

  @ApiProperty({ type: Date })
  createdAt: Date;

  @ApiProperty({ type: Date })
  updatedAt: Date;
}
