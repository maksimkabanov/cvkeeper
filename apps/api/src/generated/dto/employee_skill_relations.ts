import { Employee } from './employee';
import { ApiProperty } from '@nestjs/swagger';

export class EmployeeSkillRelations {
  @ApiProperty({ type: () => Employee })
  employee: Employee;
}
