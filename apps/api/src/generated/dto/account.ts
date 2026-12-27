import { Role, Feature } from '../client';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class Account {
  @ApiProperty({ type: String })
  id: string;

  @ApiProperty({ type: String })
  name: string;

  @ApiPropertyOptional({ type: String })
  email?: string;

  @ApiPropertyOptional({ type: Date })
  emailVerified?: Date;

  @ApiPropertyOptional({ type: Date })
  emailChangedAt?: Date;

  @ApiPropertyOptional({ type: String })
  passwordHash?: string;

  @ApiPropertyOptional({ type: String })
  googleSub?: string;

  @ApiPropertyOptional({ type: Date })
  deletedAt?: Date;

  @ApiPropertyOptional({ type: String })
  emailHash?: string;

  @ApiPropertyOptional({ type: String })
  limitsId?: string;

  @ApiProperty({ enum: Role, enumName: 'Role' })
  role: Role = Role.USER;

  @ApiProperty({ isArray: true, enum: Feature, enumName: 'Feature' })
  features: Feature[] = [];

  @ApiPropertyOptional({ type: Date })
  sharingBlockedAt?: Date;

  @ApiPropertyOptional({ type: String })
  companyId?: string;

  @ApiPropertyOptional({ type: String })
  employeeId?: string;

  @ApiPropertyOptional({ type: Date })
  deactivatedAt?: Date;

  @ApiProperty({ type: Date })
  createdAt: Date;

  @ApiProperty({ type: Date })
  updatedAt: Date;
}
