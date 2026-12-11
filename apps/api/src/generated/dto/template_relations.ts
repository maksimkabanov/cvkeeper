import { Organization } from './organization';
import { ApiProperty } from '@nestjs/swagger';

export class TemplateRelations {
  @ApiProperty({ type: () => Organization })
  organization: Organization;
}
