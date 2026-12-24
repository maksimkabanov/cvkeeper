import { Organization } from './organization';
import { ApiProperty } from '@nestjs/swagger';

export class ClientNameRelations {
  @ApiProperty({ type: () => Organization })
  organization: Organization;
}
