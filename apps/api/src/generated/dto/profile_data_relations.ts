import { Organization } from './organization';
import { ApiProperty } from '@nestjs/swagger';

export class ProfileDataRelations {
  @ApiProperty({ type: () => Organization })
  organization: Organization;
}
