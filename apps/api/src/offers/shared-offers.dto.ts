import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** The company on the page of its offer. */
export class OfferCompanyDto {
  @ApiProperty()
  name: string;

  @ApiPropertyOptional({ description: 'PNG or JPEG as a `data:` URL' })
  logo?: string;

  @ApiPropertyOptional()
  website?: string;
}

export class SharedOfferPersonDto {
  @ApiProperty()
  id: string;

  @ApiProperty({
    description: 'The name, or what stands instead of it; may be empty',
  })
  name: string;

  @ApiProperty({ description: 'May be empty' })
  role: string;

  @ApiProperty({ description: 'Plain text; may be empty' })
  summary: string;

  @ApiPropertyOptional({
    format: 'date',
    description: 'The first day they can work',
  })
  availableFrom?: string;

  @ApiPropertyOptional({
    description: 'How much of their time is free, in percent',
  })
  allocation?: number;

  @ApiPropertyOptional()
  rate?: string;
}

/** An offer as the client gets it. */
export class SharedOfferDto {
  @ApiProperty({
    description: 'Not open yet: only managers of the company get it',
  })
  draft: boolean;

  @ApiProperty()
  title: string;

  @ApiProperty({ description: 'Plain text; may be empty' })
  intro: string;

  @ApiProperty({ description: 'May be empty' })
  contactName: string;

  @ApiProperty({ description: 'May be empty' })
  contactEmail: string;

  @ApiProperty({ type: 'string', format: 'date-time' })
  expiresAt: Date;

  @ApiProperty({ type: () => OfferCompanyDto })
  company: OfferCompanyDto;

  @ApiProperty({ type: () => [SharedOfferPersonDto] })
  people: SharedOfferPersonDto[];
}
