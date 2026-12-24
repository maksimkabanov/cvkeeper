import { Organization } from './organization';
import { ApiProperty } from '@nestjs/swagger';

export class OrganizationBrandRelations {
  @ApiProperty({ type: () => Organization })
  organization: Organization;
}
