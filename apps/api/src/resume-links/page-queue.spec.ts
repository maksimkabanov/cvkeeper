import { ServiceUnavailableException } from '@nestjs/common';
import {
  AWAY_MS,
  FIRST_WAIT_MS,
  NEXT_WAIT_MS,
  PAGES_AT_ONCE,
  PageQueue,
  TURN_MS,
} from './page-queue';

describe('PageQueue', () => {
  let queue: PageQueue;
  /** The pages in the order they were begun, with what ends each. */
  let begun: string[];
  let running: Map<string, { done: () => void; fail: (e: Error) => void }>;

  beforeEach(() => {
    jest.useFakeTimers();
    queue = new PageQueue();
    begun = [];
    running = new Map();
  });

  afterEach(() => jest.useRealTimers());

  const ask = (id: string, page = id, signal = new AbortController().signal) =>
    queue.inTurn(
      { id, page },
      () => {
        begun.push(page);
        return new Promise<string>((resolve, reject) => {
          running.set(page, { done: () => resolve(page), fail: reject });
        });
      },
      signal,
    );

  /** Takes all turns, so that whoever comes next waits. */
  const fill = () => {
    const pages = Array.from({ length: PAGES_AT_ONCE }, (_, i) => `busy-${i}`);
    return pages.map((page) => ask(page));
  };
  const finish = async (page: string) => {
    // It begins once its reader has the turn
    await jest.advanceTimersByTimeAsync(0);
    running.get(page)?.done();
    await jest.advanceTimersByTimeAsync(0);
  };
  const passes = (ms: number) => jest.advanceTimersByTimeAsync(ms);

  it('makes few pages at once, in the order the readers came', async () => {
    void fill();
    void ask('a');
    void ask('b');
    await passes(0);
    expect(begun).toHaveLength(PAGES_AT_ONCE);

    await finish('busy-2');
    expect(begun.slice(PAGES_AT_ONCE)).toEqual(['a']);
    await finish('busy-0');
    expect(begun.slice(PAGES_AT_ONCE)).toEqual(['a', 'b']);
  });

  it('keeps the place of a reader who reloads the page', async () => {
    void fill();
    const left = new AbortController();
    const first = ask('a', 'a', left.signal);
    void ask('b');
    left.abort();
    await expect(first).resolves.toBe('over');

    await passes(AWAY_MS / 2);
    void ask('a');
    void ask('b');
    await finish('busy-0');
    expect(begun.at(-1)).toBe('a');
  });

  it('passes over a reader who is away, who loses the place after a while', async () => {
    void fill();
    const first = ask('a');
    await passes(FIRST_WAIT_MS);
    await expect(first).resolves.toBe('over');
    void ask('b');
    await finish('busy-0');
    expect(begun.at(-1)).toBe('b');

    void ask('c');
    await passes(AWAY_MS);
    void ask('c');
    void ask('a');
    await finish('busy-1');
    expect(begun.at(-1)).toBe('c');
  });

  it('tells a new reader soon that it takes longer, and later less often', async () => {
    void fill();
    const first = ask('a');
    await passes(FIRST_WAIT_MS);
    await expect(first).resolves.toBe('over');
    expect(queue.secondsLeft('a')).toBeGreaterThan(0);

    const ended = jest.fn();
    void ask('a').then(ended);
    await passes(NEXT_WAIT_MS - 1);
    expect(ended).not.toHaveBeenCalled();
    await passes(1);
    expect(ended).toHaveBeenCalledWith('over');
  });

  it('makes a page once for two readers and tells the second to look', async () => {
    const first = ask('a', 'page');
    const second = ask('b', 'page');
    await finish('page');

    await expect(first).resolves.toEqual({ made: 'page' });
    await expect(second).resolves.toBe('look');
    expect(begun).toEqual(['page']);
  });

  it.each([
    [
      'tells all who wait for a page that cannot be made',
      new ServiceUnavailableException(),
      (second: Promise<unknown>) =>
        expect(second).rejects.toThrow(ServiceUnavailableException),
    ],
    [
      'lets the others look when only the first is refused',
      new Error('refused'),
      (second: Promise<unknown>) => expect(second).resolves.toBe('look'),
    ],
  ])('%s, and frees the turn', async (_what, error, check) => {
    void fill().slice(1);
    await finish('busy-0');
    const outcomes = [
      expect(ask('a', 'page')).rejects.toBe(error),
      check(ask('b', 'page')),
    ];
    void ask('c');
    await passes(0);
    running.get('page')?.fail(error);
    await Promise.all(outcomes);
    await passes(0);
    expect(begun.at(-1)).toBe('c');
  });

  it('keeps the place of a reader who reloads while the page is made', async () => {
    const left = new AbortController();
    void ask('a', 'a', left.signal);
    void fill();
    void ask('b');
    await passes(0);
    left.abort();

    const again = ask('a');
    await passes(FIRST_WAIT_MS);
    await finish('a');
    await expect(again).resolves.toBe('look');
    expect(begun.filter((page) => page === 'a')).toHaveLength(1);
  });

  it('frees the turn of a page that hangs', async () => {
    const refused = Promise.all(
      fill().map((hanging) =>
        expect(hanging).rejects.toThrow(ServiceUnavailableException),
      ),
    );
    await passes(TURN_MS - 1);
    void ask('a');
    expect(begun).not.toContain('a');
    await passes(1);
    await refused;
    expect(begun).toContain('a');
  });

  it('does not count the pages readers already have', async () => {
    const ids = Array.from({ length: 40 }, (_, index) => `reader-${index}`);
    for (const id of ids) {
      void ask(id, 'page');
    }
    await finish('page');
    for (const id of ids) queue.forget(id);
    void fill();
    void ask('a');
    expect(queue.secondsLeft('a')).toBe(1);
  });

  it('lets all readers go when the process stops', async () => {
    void fill();
    const waiting = ask('a');
    queue.onModuleDestroy();
    await expect(waiting).resolves.toBe('over');
    await expect(ask('b')).resolves.toBe('over');
  });
});
