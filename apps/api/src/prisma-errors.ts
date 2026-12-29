import { Prisma } from './generated/client';

const isError = (error: unknown, code: string): boolean =>
  error instanceof Prisma.PrismaClientKnownRequestError && error.code === code;

/** Whether the database refused a second row with a value that must be unique. */
export const isDuplicate = (error: unknown): boolean => isError(error, 'P2002');

/** Whether the row a new one refers to is gone, e.g. deleted since it was read. */
export const isReferenceGone = (error: unknown): boolean =>
  isError(error, 'P2003');
