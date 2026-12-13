import { ServiceUnavailableException } from '@nestjs/common';
import { Limiter } from './limiter';

/** A job that finishes when the test says so. */
function deferred() {
  let finish!: () => void;
  const done = new Promise<void>((resolve) => (finish = resolve));
  return { finish, job: () => done };
}

const tick = () => new Promise((resolve) => setImmediate(resolve));

describe('Limiter', () => {
  it('runs at most the given number of jobs at once', async () => {
    const limiter = new Limiter(2, 5);
    const jobs = [deferred(), deferred(), deferred()];
    const started: number[] = [];
    const runs = jobs.map((d, i) =>
      limiter.run(() => {
        started.push(i);
        return d.job();
      }),
    );
    await tick();
    expect(started).toEqual([0, 1]);

    jobs[0].finish();
    await tick();
    expect(started).toEqual([0, 1, 2]);

    jobs[1].finish();
    jobs[2].finish();
    await Promise.all(runs);
  });

  it('refuses a job when the queue is full', async () => {
    const limiter = new Limiter(1, 1);
    const first = deferred();
    const second = deferred();
    const runs = [limiter.run(first.job), limiter.run(second.job)];
    await expect(limiter.run(() => Promise.resolve())).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
    first.finish();
    second.finish();
    await Promise.all(runs);
  });

  it('frees the slot when a job fails', async () => {
    const limiter = new Limiter(1, 0);
    await expect(
      limiter.run(() => Promise.reject(new Error('boom'))),
    ).rejects.toThrow('boom');
    await expect(limiter.run(() => Promise.resolve(7))).resolves.toBe(7);
  });
});
