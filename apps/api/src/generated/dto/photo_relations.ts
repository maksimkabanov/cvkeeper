import { User } from './user';
import { Organization } from './organization';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class PhotoRelations {
  @ApiPropertyOptional({ type: () => User })
  user?: User;

  @ApiPropertyOptional({ type: () => Organization })
  organization?: Organization;
}
