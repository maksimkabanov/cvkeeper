import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class EmailCode {
  @ApiProperty({ type: String })
  id: string;

  @ApiProperty({ type: String })
  userId: string;

  @ApiProperty({ type: String })
  purpose: string;

  @ApiProperty({ type: String })
  codeHash: string;

  @ApiPropertyOptional({ type: String })
  newEmail?: string;

  @ApiProperty({ type: Number })
  attempts: number;

  @ApiProperty({ type: Date })
  expiresAt: Date;

  @ApiPropertyOptional({ type: Date })
  consumedAt?: Date;

  @ApiProperty({ type: String })
  sentVia: string = 'RESEND';

  @ApiProperty({ type: Date })
  createdAt: Date;
}
