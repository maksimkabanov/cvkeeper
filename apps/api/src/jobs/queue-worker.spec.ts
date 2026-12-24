import { Injectable, Module } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { QueueWorker } from './queue-worker';

const settle = () => new Promise((resolve) => setImmediate(resolve));

/** Has a job at any time; each one ends when the test says so. */
abstract class BusyWorker extends QueueWorker {
  taken = 0;
  finish = () => {};

  constructor() {
    super('test', 1);
  }

  async runNext(): Promise<boolean> {
    this.taken += 1;
    await new Promise<void>((resolve) => {
      this.finish = resolve;
    });
    return true;
  }

  protected cleanQueue(): Promise<void> {
    return Promise.resolve();
  }
}

@Injectable()
class FirstWorker extends BusyWorker {}
@Injectable()
class SecondWorker extends BusyWorker {}
@Module({ providers: [FirstWorker] })
class FirstModule {}
@Module({ providers: [SecondWorker] })
class SecondModule {}

describe('QueueWorker', () => {
  // Nest closes modules one after another, and the time to stop is short
  it('takes no job while the worker of another module finishes its own', async () => {
    const app = await Test.createTestingModule({
      imports: [FirstModule, SecondModule],
    }).compile();
    await app.init();
    const workers = [app.get(FirstWorker), app.get(SecondWorker)];
    workers.forEach((worker) => worker.start());

    let closed = false;
    const closing = app.close().then(() => {
      closed = true;
    });
    // Whichever module is closed last must not go on when its job ends
    for (const worker of workers) {
      await settle();
      expect(closed).toBe(false);
      worker.finish();
    }
    await settle();
    workers.forEach((worker) => worker.finish());
    await closing;

    expect(workers.map(({ taken }) => taken)).toEqual([1, 1]);
  });
});
