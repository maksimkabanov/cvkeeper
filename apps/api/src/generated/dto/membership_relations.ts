import { Organization } from './organization';
import { ApiProperty } from '@nestjs/swagger';

export class MembershipRelations {
  @ApiProperty({ type: () => Organization })
  organization: Organization;
}
