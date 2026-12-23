import { ResumeLink } from './resume_link';
import { ApiProperty } from '@nestjs/swagger';

export class PageTicketRelations {
  @ApiProperty({ type: () => ResumeLink })
  link: ResumeLink;
}
