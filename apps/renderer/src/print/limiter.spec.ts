import { ServiceUnavailableException } from '@nestjs/common';
import { reportError } from '@repo/error-reporting';
import { Limiter } from './limiter';
import { TooManyPrintsException } from './too-many-prints';

jest.mock('@repo/error-reporting', () => ({ reportError: jest.fn() }));

const tick = () => new Promise((resolve) => setImmediate(resolve));

/** Starts jobs that finish when the test says so and notes their order. */
function harness(limiter: Limiter) {
  const started: string[] = [];
  const finish: Record<string, () => void> = {};
  const runs: Promise<void>[] = [];
  return {
    started,
    add(userId: string, name: string) {
      const run = limiter.run(userId, () => {
        started.push(name);
        return new Promise<void>((resolve) => (finish[name] = resolve));
      });
      runs.push(run);
      return run;
    },
    async finish(...names: string[]) {
      for (const name of names) {
        finish[name]();
        await tick();
      }
    },
    done: () => Promise.all(runs),
  };
}

describe('Limiter', () => {
  beforeEach(() => jest.mocked(reportError).mockClear());

  it('runs at most the given number of jobs at once', async () => {
    const jobs = harness(
      new Limiter({ active: 2, waiting: 5, waitingPerUser: 5 }),
    );
    void jobs.add('a', 'a1');
    void jobs.add('b', 'b1');
    void jobs.add('c', 'c1');
    expect(jobs.started).toEqual(['a1', 'b1']);

    await jobs.finish('a1');
    expect(jobs.started).toEqual(['a1', 'b1', 'c1']);

    await jobs.finish('b1', 'c1');
    await jobs.done();
  });

  it('runs one job of a user at a time and lets others pass', async () => {
    const jobs = harness(
      new Limiter({ active: 2, waiting: 5, waitingPerUser: 5 }),
    );
    void jobs.add('a', 'a1');
    void jobs.add('a', 'a2');
    void jobs.add('a', 'a3');
    // A place is free, but not for the same user.
    expect(jobs.started).toEqual(['a1']);

    void jobs.add('b', 'b1');
    void jobs.add('c', 'c1');
    expect(jobs.started).toEqual(['a1', 'b1']);

    // `a` still runs, so the place goes to `c`, who came later than `a2`.
    await jobs.finish('b1');
    expect(jobs.started).toEqual(['a1', 'b1', 'c1']);

    await jobs.finish('a1', 'a2', 'a3', 'c1');
    expect(jobs.started).toEqual(['a1', 'b1', 'c1', 'a2', 'a3']);
    await jobs.done();
  });

  it('refuses a user with too many waiting jobs, but not the others', async () => {
    const jobs = harness(
      new Limiter({ active: 1, waiting: 5, waitingPerUser: 1 }),
    );
    void jobs.add('a', 'a1');
    void jobs.add('a', 'a2');
    await expect(jobs.add('a', 'a3')).rejects.toBeInstanceOf(
      TooManyPrintsException,
    );
    expect(reportError).not.toHaveBeenCalled();
    const other = jobs.add('b', 'b1');

    await jobs.finish('a1', 'a2', 'b1');
    await expect(other).resolves.toBeUndefined();
  });

  it('refuses everyone when the queue is full and reports it', async () => {
    const jobs = harness(
      new Limiter({ active: 1, waiting: 1, waitingPerUser: 1 }),
    );
    void jobs.add('a', 'a1');
    void jobs.add('b', 'b1');
    await expect(jobs.add('c', 'c1')).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
    expect(reportError).toHaveBeenCalledWith(
      expect.any(ServiceUnavailableException),
      { operation: 'print' },
    );
    await jobs.finish('a1', 'b1');
  });

  it('frees the place when a job fails', async () => {
    const limiter = new Limiter({ active: 1, waiting: 0, waitingPerUser: 0 });
    await expect(
      limiter.run('a', () => Promise.reject(new Error('boom'))),
    ).rejects.toThrow('boom');
    await expect(limiter.run('a', () => Promise.resolve(7))).resolves.toBe(7);
  });
});
