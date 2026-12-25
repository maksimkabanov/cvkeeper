import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class PageTicket {
  @ApiProperty({ type: String })
  id: string;

  @ApiPropertyOptional({ type: String })
  linkId?: string;

  @ApiPropertyOptional({ type: String })
  offerPersonId?: string;

  @ApiProperty({ type: String })
  page: string;

  @ApiProperty({ type: String })
  request: string;

  @ApiProperty({ type: Date })
  createdAt: Date;

  @ApiProperty({ type: Date })
  keptUntil: Date;

  @ApiPropertyOptional({ type: Date })
  lockedUntil?: Date;
}
