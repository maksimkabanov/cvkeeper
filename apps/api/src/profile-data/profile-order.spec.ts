import { BadRequestException } from '@nestjs/common';
import { decodeCursor } from '../pagination/pagination';
import { decodePosition, encodePosition, sortKeyOf } from './profile-order';

const encode = (value: unknown) =>
  Buffer.from(JSON.stringify(value)).toString('base64url');

// The order itself is checked against Postgres in test/profile-list.e2e-spec.ts
describe('profile order', () => {
  const updated = { sort: 'updated_desc' } as const;
  const byTitle = { sort: 'title_asc', group: 'project' } as const;
  const at = new Date('2026-01-02T03:04:05.678Z');

  it('keeps the cursor of the default order, which open tabs hold', () => {
    const cursor = encodePosition(updated, { sortKey: at, id: 'pd-1' });

    expect(decodeCursor(cursor)).toEqual({ updatedAt: at, id: 'pd-1' });
    expect(decodePosition(updated, cursor)).toEqual({
      sortKey: at,
      id: 'pd-1',
    });
  });

  it.each([
    [byTitle, { groupKey: 'acme', sortKey: 'CV 2', id: 'pd-1' }],
    [byTitle, { groupKey: '', sortKey: 'Резюме', id: 'pd-1' }],
    [{ sort: 'title_desc' } as const, { sortKey: 'CV', id: 'pd-1' }],
    [{ sort: 'created_desc' } as const, { sortKey: at, id: 'pd-1' }],
    [
      { sort: 'updated_desc', group: 'name' } as const,
      { groupKey: 'jane', sortKey: at, id: 'pd-1' },
    ],
  ])('round-trips a position of %j', (arrangement, position) => {
    expect(
      decodePosition(arrangement, encodePosition(arrangement, position)),
    ).toEqual(position);
  });

  it.each([
    ['another sort', ['title_desc', 'project', 'acme', 'CV', 'pd-1']],
    ['another group', ['title_asc', 'name', 'acme', 'CV', 'pd-1']],
    ['no group key', ['title_asc', 'project', null, 'CV', 'pd-1']],
    ['a number for a title', ['title_asc', 'project', 'acme', 1, 'pd-1']],
    ['an empty id', ['title_asc', 'project', 'acme', 'CV', '']],
    ['a NUL', ['title_asc', 'project', 'acme', 'C\0V', 'pd-1']],
    ['the default order', [at.toISOString(), 'pd-1']],
    ['an object', {}],
  ])('rejects a cursor with %s', (_case, value) => {
    expect(() => decodePosition(byTitle, encode(value))).toThrow(
      BadRequestException,
    );
  });

  it('rejects a bad date and text that is not JSON', () => {
    const created = { sort: 'created_desc' } as const;
    const badDate = encode(['created_desc', null, null, 'yesterday', 'pd-1']);

    expect(() => decodePosition(created, badDate)).toThrow(BadRequestException);
    expect(() => decodePosition(created, 'nope')).toThrow(BadRequestException);
  });

  it('takes the value a list is sorted by', () => {
    const row = { title: 'CV', createdAt: new Date(1), updatedAt: new Date(2) };

    expect(sortKeyOf('updated_desc', row)).toBe(row.updatedAt);
    expect(sortKeyOf('created_desc', row)).toBe(row.createdAt);
    expect(sortKeyOf('title_asc', row)).toBe('CV');
    expect(sortKeyOf('title_desc', row)).toBe('CV');
  });
});
