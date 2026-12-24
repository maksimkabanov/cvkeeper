import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';
import { VISIT_SOURCES, type VisitSource } from './site-events';

export class VisitDto {
  @ApiProperty({
    enum: VISIT_SOURCES,
    description: 'Where the visitor came from, one of a fixed list',
  })
  @IsIn(VISIT_SOURCES)
  source!: VisitSource;
}
