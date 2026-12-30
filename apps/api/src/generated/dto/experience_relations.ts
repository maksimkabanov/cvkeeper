import { User } from './user';
import { ApiProperty } from '@nestjs/swagger';

export class ExperienceRelations {
  @ApiProperty({ type: () => User })
  user: User;
}
