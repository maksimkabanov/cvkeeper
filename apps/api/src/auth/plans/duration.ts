import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsInt, Max, Min } from 'class-validator';

import { DurationUnit } from '../../generated/client';

/** Of either unit: more than anyone gives, small enough for any date. */
export const DURATION_MAX = 365;

/** How long a plan is given for. */
export class DurationDto {
  @ApiProperty({ minimum: 1, maximum: DURATION_MAX })
  @IsInt()
  @Min(1)
  @Max(DURATION_MAX)
  count!: number;

  @ApiProperty({ enum: DurationUnit, enumName: 'DurationUnit' })
  @IsEnum(DurationUnit)
  unit!: DurationUnit;
}

/**
 * The moment so much later. A month ends on the same day of the next one, or
 * on its last day: January 31 and a month is February 28.
 */
export function addDuration(from: Date, { count, unit }: DurationDto): Date {
  const end = new Date(from);
  if (unit === 'DAY') {
    end.setUTCDate(end.getUTCDate() + count);
    return end;
  }
  end.setUTCMonth(end.getUTCMonth() + count);
  // Too long for the month it came to, the day went over into the next one
  if (end.getUTCDate() !== from.getUTCDate()) end.setUTCDate(0);
  return end;
}
