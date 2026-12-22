import { User } from './user';
import { ApiProperty } from '@nestjs/swagger';

export class UserPreferencesRelations {
  @ApiProperty({ type: () => User })
  user: User;
}
