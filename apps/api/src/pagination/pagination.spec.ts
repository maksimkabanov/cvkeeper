import { BadRequestException } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import {
  afterCursor,
  decodeCursor,
  encodeCursor,
  PAGE_LIMIT_DEFAULT,
  PAGE_LIMIT_MAX,
  pageArgs,
  PageQueryDto,
  toPage,
} from './pagination';

const at = (iso: string) => new Date(iso);

describe('pagination', () => {
  describe('cursor', () => {
    it('round-trips updatedAt and id', () => {
      const cursor = { updatedAt: at('2026-01-02T03:04:05.678Z'), id: 'pd-1' };

      expect(decodeCursor(encodeCursor(cursor))).toEqual(cursor);
    });

    it.each([
      ['not base64 JSON', 'not-a-cursor'],
      ['a JSON object', Buffer.from('{}').toString('base64url')],
      [
        'a bad date',
        Buffer.from(JSON.stringify(['yesterday', 'pd-1'])).toString(
          'base64url',
        ),
      ],
      [
        'an empty id',
        Buffer.from(JSON.stringify(['2026-01-01T00:00:00Z', ''])).toString(
          'base64url',
        ),
      ],
      [
        'a NUL, which Postgres refuses',
        Buffer.from(JSON.stringify(['2026-01-01T00:00:00Z', 'pd\0'])).toString(
          'base64url',
        ),
      ],
    ])('rejects %s with 400', (_case, cursor) => {
      expect(() => decodeCursor(cursor)).toThrow(BadRequestException);
    });
  });

  describe('pageArgs', () => {
    it('takes one row more than the limit, the default one when not given', () => {
      expect(pageArgs({})).toEqual({
        limit: PAGE_LIMIT_DEFAULT,
        take: PAGE_LIMIT_DEFAULT + 1,
        after: undefined,
      });
      expect(pageArgs({ limit: 5 }).take).toBe(6);
    });
  });

  describe('afterCursor', () => {
    it('adds nothing on the first page', () => {
      expect(afterCursor(undefined)).toEqual({});
    });

    it('continues after the last item in updatedAt desc, id desc order', () => {
      const updatedAt = at('2026-01-02');

      expect(afterCursor({ updatedAt, id: 'b' })).toEqual({
        OR: [{ updatedAt: { lt: updatedAt } }, { updatedAt, id: { lt: 'b' } }],
      });
    });
  });

  describe('toPage', () => {
    const rows = ['c', 'b', 'a'].map((id, index) => ({
      id,
      updatedAt: at(`2026-01-0${3 - index}`),
    }));

    it('drops the extra row and points the cursor after the last item kept', () => {
      const page = toPage(rows, 2);

      expect(page.items.map((row) => row.id)).toEqual(['c', 'b']);
      expect(decodeCursor(page.nextCursor!)).toEqual(rows[1]);
    });

    it('has no cursor on the last page', () => {
      expect(toPage(rows, 3).nextCursor).toBeNull();
      expect(toPage([], 3)).toEqual({ items: [], nextCursor: null });
    });
  });

  describe('PageQueryDto', () => {
    const errorsOf = async (query: Record<string, string>) =>
      (await validate(plainToInstance(PageQueryDto, query))).map(
        (error) => error.property,
      );

    it('accepts a limit from the query string', async () => {
      const dto = plainToInstance(PageQueryDto, { limit: '20' });

      expect(dto.limit).toBe(20);
      await expect(errorsOf({ limit: '20' })).resolves.toEqual([]);
    });

    it.each(['0', String(PAGE_LIMIT_MAX + 1), '1.5', 'ten'])(
      'rejects limit=%s',
      async (limit) => {
        await expect(errorsOf({ limit })).resolves.toEqual(['limit']);
      },
    );
  });
});
