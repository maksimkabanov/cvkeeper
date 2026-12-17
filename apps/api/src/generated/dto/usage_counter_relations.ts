import { User } from './user';
import { ApiProperty } from '@nestjs/swagger';

export class UsageCounterRelations {
  @ApiProperty({ type: () => User })
  user: User;
}
