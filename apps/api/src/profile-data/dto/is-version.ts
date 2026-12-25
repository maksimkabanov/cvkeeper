import { applyDecorators } from '@nestjs/common';
import { IsISO8601, IsString, Matches } from 'class-validator';

/** `updatedAt` of a record, sent back as the api returned it. */
export const IsVersion = () =>
  applyDecorators(
    IsString(),
    IsISO8601({ strict: true }),
    // ISO 8601 has forms `Date` cannot read, such as 2026-W01
    Matches(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d{1,3})?Z$/, {
      message: '$property must be a time in UTC as the api returns it',
    }),
  );
