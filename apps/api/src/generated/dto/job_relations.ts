import { User } from './user';
import { ApiProperty } from '@nestjs/swagger';

export class JobRelations {
  @ApiProperty({ type: () => User })
  createdBy: User;
}
