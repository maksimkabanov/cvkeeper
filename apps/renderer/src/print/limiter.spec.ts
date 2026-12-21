import { ServiceUnavailableException } from '@nestjs/common';
import { reportError } from '@repo/error-reporting';
import { Limiter } from './limiter';

jest.mock('@repo/error-reporting', () => ({ reportError: jest.fn() }));

const tick = () => new Promise((resolve) => setImmediate(resolve));

/** Starts jobs that finish when the test says so and notes their order. */
function harness(limiter: Limiter) {
  const started: string[] = [];
  const finish: Record<string, () => void> = {};
  return {
    started,
    add: (name: string) =>
      limiter.run(() => {
        started.push(name);
        return new Promise<void>((resolve) => (finish[name] = resolve));
      }),
    async finish(name: string) {
      finish[name]();
      await tick();
    },
  };
}

describe('Limiter', () => {
  beforeEach(() => jest.mocked(reportError).mockClear());

  it('runs at most the given number of jobs, in the order they came', async () => {
    const jobs = harness(new Limiter({ active: 2, waiting: 5 }));
    const all = ['a', 'b', 'c', 'd'].map((name) => jobs.add(name));
    expect(jobs.started).toEqual(['a', 'b']);

    await jobs.finish('b');
    expect(jobs.started).toEqual(['a', 'b', 'c']);
    await jobs.finish('a');
    expect(jobs.started).toEqual(['a', 'b', 'c', 'd']);

    await jobs.finish('c');
    await jobs.finish('d');
    await Promise.all(all);
  });

  it('refuses a job when the queue is full and reports it', async () => {
    const jobs = harness(new Limiter({ active: 1, waiting: 1 }));
    const all = [jobs.add('a'), jobs.add('b')];
    await expect(jobs.add('c')).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
    expect(reportError).toHaveBeenCalledWith(
      expect.any(ServiceUnavailableException),
      { operation: 'print' },
    );
    await jobs.finish('a');
    await jobs.finish('b');
    await Promise.all(all);
  });

  it('frees the place when a job fails', async () => {
    const limiter = new Limiter({ active: 1, waiting: 0 });
    await expect(
      limiter.run(() => Promise.reject(new Error('boom'))),
    ).rejects.toThrow('boom');
    await expect(limiter.run(() => Promise.resolve(7))).resolves.toBe(7);
  });
});
