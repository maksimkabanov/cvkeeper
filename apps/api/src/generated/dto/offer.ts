import { LinkAccess, OfferStatus } from '../client';
import { ApiProperty } from '@nestjs/swagger';

export class Offer {
  @ApiProperty({ type: String })
  id: string;

  @ApiProperty({ type: String })
  organizationId: string;

  @ApiProperty({ type: String })
  code: string;

  @ApiProperty({ type: String })
  title: string;

  @ApiProperty({ type: String })
  clientName: string;

  @ApiProperty({ type: String })
  intro: string;

  @ApiProperty({ type: String })
  contactName: string;

  @ApiProperty({ type: String })
  contactEmail: string;

  @ApiProperty({ type: Boolean })
  showRates: boolean;

  @ApiProperty({ enum: LinkAccess, enumName: 'LinkAccess' })
  access: LinkAccess = LinkAccess.ANYONE;

  @ApiProperty({ enum: OfferStatus, enumName: 'OfferStatus' })
  status: OfferStatus = OfferStatus.DRAFT;

  @ApiProperty({ type: Date })
  expiresAt: Date;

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
