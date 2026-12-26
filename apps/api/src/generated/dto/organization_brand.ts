import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class OrganizationBrand {
  @ApiProperty({ type: String })
  organizationId: string;

  @ApiPropertyOptional({ type: String })
  logo?: string;

  @ApiProperty({ type: String })
  website: string;

  @ApiProperty({ type: String })
  email: string;

  @ApiProperty({ type: String })
  phone: string;

  @ApiProperty({ type: Boolean })
  onNamedResumes: boolean;
}
