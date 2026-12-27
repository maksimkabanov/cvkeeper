import { ApiProperty } from '@nestjs/swagger';

/** Whether a print would cost the user anything. */
export class PrintReadyDto {
  @ApiProperty({
    description: 'The PDF is there or being made, so asking for it is free',
  })
  ready: boolean;
}
