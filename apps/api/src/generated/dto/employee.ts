import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class Employee {
  @ApiProperty({ type: String })
  id: string;

  @ApiProperty({ type: String })
  organizationId: string;

  @ApiProperty({ type: String })
  fullName: string;

  @ApiPropertyOptional({ type: String })
  email?: string;

  @ApiPropertyOptional({ type: String })
  userId?: string;

  @ApiProperty({ type: Date })
  createdAt: Date;
}
