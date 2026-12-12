import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { TAG_STYLES, type TagStyle } from '../../render/settings';

/** Settings a template offers; a missing one does not apply to it. */
export class TemplateSettingsDto {
  @ApiPropertyOptional({ description: 'Default of text splitting' })
  splitText?: boolean;

  @ApiPropertyOptional({ enum: TAG_STYLES })
  tagStyle?: TagStyle;

  @ApiPropertyOptional({ example: '#1f2937' })
  accentColor?: string;

  @ApiPropertyOptional()
  showPhoto?: boolean;
}

export class TemplateDto {
  @ApiProperty({ example: 'classic' })
  id: string;

  @ApiProperty({ example: 'Classic' })
  name: string;

  @ApiProperty()
  description: string;

  @ApiProperty({
    type: () => TemplateSettingsDto,
    description: 'Settings the template offers, each with its default',
  })
  settings: TemplateSettingsDto;
}
