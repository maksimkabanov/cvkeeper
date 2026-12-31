import { Logger } from '@nestjs/common';
import { UnpaidModelError } from '../language-model/unpaid';
import { ATTEMPTS_MAX, CONCURRENT_READS, ParseQueue } from './parse-queue';
import { ParseWorker } from './parse-worker';
import { ModelBusyError, ResumeFileError } from './resume-extractor';

const FILE = new Uint8Array(Buffer.from('%PDF-1.7 test'));
const DRAFT = { basics: { name: 'Jane Doe' } };
const createdAt = new Date();
const job = (id: string, attempts = 1) => ({
  id,
  attempts,
  file: FILE,
  createdAt,
});

/** Lets everything that does not wait for a timer happen. */
const settle = () => new Promise((resolve) => setImmediate(resolve));

describe('ParseWorker', () => {
  const queue = {
    claim: jest.fn(),
    succeed: jest.fn(),
    fail: jest.fn(),
    failUnpaid: jest.fn(),
    retry: jest.fn(),
    postpone: jest.fn(),
    cleanUp: jest.fn(),
    tookMs: jest.fn(),
  };
  const extractor = { enabled: true, read: jest.fn() };
  let worker: ParseWorker;
  let log: jest.SpyInstance;

  beforeEach(() => {
    jest.resetAllMocks();
    log = jest.spyOn(Logger.prototype, 'error').mockImplementation();
    queue.claim.mockResolvedValue(undefined);
    queue.succeed.mockResolvedValue(true);
    queue.cleanUp.mockResolvedValue(0);
    extractor.enabled = true;
    extractor.read.mockResolvedValue(DRAFT);
    worker = new ParseWorker(queue as unknown as ParseQueue, extractor);
  });

  afterEach(async () => {
    worker.onModuleDestroy();
    await worker.beforeApplicationShutdown();
    log.mockRestore();
  });

  it('stores what it read', async () => {
    queue.claim.mockResolvedValueOnce(job('a'));

    await expect(worker.runNext()).resolves.toBe(true);

    expect(extractor.read).toHaveBeenCalledWith(Buffer.from(FILE));
    expect(queue.succeed).toHaveBeenCalledWith(job('a'), DRAFT);
    await expect(worker.runNext()).resolves.toBe(false);
  });

  it('does not try a wrong file again', async () => {
    queue.claim.mockResolvedValueOnce(job('a'));
    extractor.read.mockRejectedValue(new ResumeFileError('NOT_A_RESUME'));

    await worker.runNext();

    expect(queue.fail).toHaveBeenCalledWith(job('a'), 'NOT_A_RESUME');
    expect(queue.retry).not.toHaveBeenCalled();
    expect(log).not.toHaveBeenCalled();
  });

  it('does not try again while the model is not paid for', async () => {
    queue.claim.mockResolvedValueOnce(job('a'));
    extractor.read.mockRejectedValue(new UnpaidModelError());

    await worker.runNext();

    expect(queue.failUnpaid).toHaveBeenCalledWith(job('a'));
    expect(queue.retry).not.toHaveBeenCalled();
  });

  it('tries again when the model fails, but not for ever', async () => {
    extractor.read.mockRejectedValue(new Error('overloaded'));
    queue.claim
      .mockResolvedValueOnce(job('a'))
      .mockResolvedValueOnce(job('a', ATTEMPTS_MAX));

    await worker.runNext();
    expect(queue.retry).toHaveBeenCalledWith(job('a'));
    expect(queue.fail).not.toHaveBeenCalled();

    await worker.runNext();
    expect(queue.fail).toHaveBeenCalledWith(job('a', ATTEMPTS_MAX), 'FAILED');
    expect(log).toHaveBeenCalledTimes(2);
  });

  it('reads a file later when the model is busy, but not for ever', async () => {
    extractor.read.mockRejectedValue(new ModelBusyError(7_000));
    queue.claim.mockResolvedValue(job('a', ATTEMPTS_MAX));
    queue.postpone.mockResolvedValueOnce(true).mockResolvedValueOnce(false);

    await worker.runNext();
    expect(queue.postpone).toHaveBeenCalledWith(job('a', ATTEMPTS_MAX), 7_000);
    expect(queue.fail).not.toHaveBeenCalled();

    await worker.runNext();
    expect(queue.fail).toHaveBeenCalledWith(job('a', ATTEMPTS_MAX), 'FAILED');
  });

  it('leaves a job it cannot store to its lease', async () => {
    queue.claim.mockResolvedValueOnce(job('a'));
    queue.succeed.mockRejectedValue(new Error('no database'));

    await expect(worker.runNext()).rejects.toThrow('no database');

    expect(queue.fail).not.toHaveBeenCalled();
    expect(queue.retry).not.toHaveBeenCalled();
  });

  it('reads a few files at a time and finishes them before it stops', async () => {
    const finish: (() => void)[] = [];
    extractor.read.mockImplementation(
      () =>
        new Promise((resolve) => {
          finish.push(() => resolve(DRAFT));
        }),
    );
    let id = 0;
    queue.claim.mockImplementation(() => Promise.resolve(job(`job-${++id}`)));

    worker.start();
    await settle();
    expect(extractor.read).toHaveBeenCalledTimes(CONCURRENT_READS);

    let stopped = false;
    worker.onModuleDestroy();
    const stop = worker.beforeApplicationShutdown().then(() => {
      stopped = true;
    });
    await settle();
    expect(stopped).toBe(false);

    finish.forEach((done) => done());
    await stop;
    expect(queue.succeed).toHaveBeenCalledTimes(CONCURRENT_READS);
    expect(queue.claim).toHaveBeenCalledTimes(CONCURRENT_READS);
  });

  it('takes a new file at once when woken', async () => {
    worker.start();
    await settle();
    queue.claim.mockResolvedValueOnce(job('a'));

    worker.wake();
    await settle();

    expect(queue.succeed).toHaveBeenCalledWith(job('a'), DRAFT);
  });

  it('goes on after the database fails', async () => {
    queue.claim.mockRejectedValueOnce(new Error('no database'));
    worker.start();
    await settle();
    queue.claim.mockResolvedValueOnce(job('a'));

    worker.wake();
    await settle();

    expect(queue.succeed).toHaveBeenCalledTimes(1);
  });

  it('only cleans up without a model', async () => {
    extractor.enabled = false;

    worker.start();
    await settle();

    expect(queue.cleanUp).toHaveBeenCalledTimes(1);
    expect(queue.claim).not.toHaveBeenCalled();
  });
});
