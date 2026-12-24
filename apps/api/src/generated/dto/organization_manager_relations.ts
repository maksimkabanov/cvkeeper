import { User } from './user';
import { Organization } from './organization';
import { ApiProperty } from '@nestjs/swagger';

export class OrganizationManagerRelations {
  @ApiProperty({ type: () => User })
  user: User;

  @ApiProperty({ type: () => Organization })
  organization: Organization;
}
