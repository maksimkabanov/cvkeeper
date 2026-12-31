import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class EmployeeSkill {
  @ApiProperty({ type: String })
  employeeId: string;

  @ApiProperty({ type: String })
  key: string;

  @ApiProperty({ type: String })
  name: string;

  @ApiPropertyOptional({ type: Number })
  level?: number;

  @ApiPropertyOptional({ type: Number })
  proposedLevel?: number;
}
