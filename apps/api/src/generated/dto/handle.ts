import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class Handle {
  @ApiProperty({ type: String })
  name: string;

  @ApiPropertyOptional({ type: String })
  userId?: string;

  @ApiPropertyOptional({ type: String })
  organizationId?: string;
}
