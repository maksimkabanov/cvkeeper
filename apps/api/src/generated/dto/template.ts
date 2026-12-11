import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class Template {
  @ApiProperty({ type: String })
  id: string;

  @ApiProperty({ type: String })
  title: string;

  @ApiProperty({ type: String })
  basePreset: string;

  @ApiPropertyOptional({ type: String })
  handlebarsCode?: string;

  @ApiProperty({ type: String })
  orgId: string;

  @ApiProperty({ type: String })
  createdById: string;

  @ApiProperty({ type: Date })
  createdAt: Date;

  @ApiProperty({ type: Date })
  updatedAt: Date;
}
