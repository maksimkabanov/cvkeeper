import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class Organization {
  @ApiProperty({ type: String })
  id: string;

  @ApiProperty({ type: String })
  name: string;

  @ApiProperty({ type: String })
  limitsId: string;

  @ApiProperty({ type: Date })
  createdAt: Date;

  @ApiProperty({ type: Number })
  employeeTailorings: number;

  @ApiPropertyOptional({ type: Object })
  look?: object;
}
