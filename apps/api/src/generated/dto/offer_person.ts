import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class OfferPerson {
  @ApiProperty({ type: String })
  id: string;

  @ApiProperty({ type: String })
  offerId: string;

  @ApiProperty({ type: String })
  profileDataId: string;

  @ApiProperty({ type: Number })
  position: number;

  @ApiProperty({ type: String })
  role: string;

  @ApiProperty({ type: String })
  summary: string;

  @ApiPropertyOptional({ type: Date })
  availableFrom?: Date;

  @ApiPropertyOptional({ type: Number })
  allocation?: number;

  @ApiProperty({ type: String })
  rate: string;

  @ApiProperty({ type: Boolean })
  anonymous: boolean = true;

  @ApiProperty({ type: String })
  alias: string;

  @ApiProperty({ type: Object })
  content: object;

  @ApiProperty({ type: Date })
  contentAt: Date;

  @ApiProperty({ type: Number })
  version: number;
}
