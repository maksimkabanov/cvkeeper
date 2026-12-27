import { createFakePrisma } from '../../../test/auth/fake-prisma';
import { CompanyTurnsService } from './company-turns.service';

describe('CompanyTurnsService', () => {
  const settle = () => new Promise((resolve) => setImmediate(resolve));

  it('runs one change of a company at a time, and does not let it hold up the others', async () => {
    const turns = new CompanyTurnsService(createFakePrisma().prisma);
    const begun: string[] = [];
    const ends: (() => void)[] = [];
    const take = (owner: string, name: string) =>
      turns.take(owner, async () => {
        begun.push(name);
        await new Promise<void>((resolve) => ends.push(resolve));
      });

    const all = [
      ...['a1', 'a2', 'a3', 'a4'].map((name) => take('a', name)),
      take('b', 'b1'),
      take('c', 'c1'),
      take('d', 'd1'),
    ];
    await settle();
    // Three at once, each of another company
    expect(begun).toEqual(['a1', 'b1', 'c1']);

    while (begun.length < all.length || ends.length) {
      ends.shift()?.();
      await settle();
    }
    await Promise.all(all);
    expect(begun.slice(3).sort()).toEqual(['a2', 'a3', 'a4', 'd1']);
  });

  it('gives up waiting after a while, and leaves the line in order', async () => {
    jest.useFakeTimers({ doNotFake: ['setImmediate'] });
    try {
      const turns = new CompanyTurnsService(createFakePrisma().prisma);
      let end = () => {};
      const first = turns.take(
        'a',
        () => new Promise<void>((resolve) => (end = resolve)),
      );
      const second = expect(
        turns.take('a', () => Promise.resolve('never')),
      ).rejects.toMatchObject({ status: 503 });
      await settle();
      jest.advanceTimersByTime(10_000);
      await second;
      end();
      await first;
      await expect(turns.take('a', () => Promise.resolve('ok'))).resolves.toBe(
        'ok',
      );
    } finally {
      jest.useRealTimers();
    }
  });
});
