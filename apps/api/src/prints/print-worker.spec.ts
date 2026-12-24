import { Logger, ServiceUnavailableException } from '@nestjs/common';
import { reportError } from '@repo/error-reporting';
import { ATTEMPTS_MAX, type PrintQueue } from './print-queue';
import { PrintWorker } from './print-worker';
import { type RendererClient, RendererRefusal } from './renderer-client';

jest.mock('@repo/error-reporting', () => ({ reportError: jest.fn() }));

const REQUEST = new Uint8Array(Buffer.from('{}'));
const PRINTED = { pdf: Buffer.from('%PDF-'), disposition: 'attachment' };
const job = (attempts = 1) => ({ id: 'a', attempts, request: REQUEST });
const run = (attempts = 1) => ({ id: 'a', attempts });
const settle = () => new Promise((resolve) => setImmediate(resolve));

describe('PrintWorker', () => {
  const queue = {
    claim: jest.fn(),
    succeed: jest.fn(),
    fail: jest.fn(),
    retry: jest.fn(),
    cleanUp: jest.fn(),
    cancelAbandoned: jest.fn(),
    tookMs: jest.fn(),
  };
  const renderer = { print: jest.fn() };
  let worker: PrintWorker;
  let log: jest.SpyInstance;

  beforeEach(() => {
    jest.resetAllMocks();
    log = jest.spyOn(Logger.prototype, 'error').mockImplementation();
    queue.claim.mockResolvedValue(undefined);
    queue.succeed.mockResolvedValue(true);
    queue.cleanUp.mockResolvedValue(0);
    renderer.print.mockResolvedValue(PRINTED);
    worker = new PrintWorker(
      queue as unknown as PrintQueue,
      renderer as unknown as RendererClient,
    );
  });

  afterEach(async () => {
    worker.onModuleDestroy();
    await worker.beforeApplicationShutdown();
    log.mockRestore();
  });

  it('stores what the renderer printed', async () => {
    queue.claim.mockResolvedValueOnce(job());

    await expect(worker.runNext()).resolves.toBe(true);

    expect(renderer.print).toHaveBeenCalledWith(REQUEST);
    expect(queue.succeed).toHaveBeenCalledWith(
      expect.objectContaining(run()),
      PRINTED,
    );
    await expect(worker.runNext()).resolves.toBe(false);
  });

  it('does not try a wrong request again', async () => {
    queue.claim.mockResolvedValueOnce(job());
    renderer.print.mockRejectedValue(new RendererRefusal(400));

    await worker.runNext();

    expect(queue.fail).toHaveBeenCalledWith(run(), 'REFUSED');
    expect(queue.retry).not.toHaveBeenCalled();
  });

  it.each([
    new RendererRefusal(401),
    new RendererRefusal(503),
    new ServiceUnavailableException(),
  ])('tries again after "%s", but not for ever', async (error) => {
    renderer.print.mockRejectedValue(error);
    queue.claim
      .mockResolvedValueOnce(job())
      .mockResolvedValueOnce(job(ATTEMPTS_MAX));

    await worker.runNext();
    expect(queue.retry).toHaveBeenCalledWith(run());
    expect(queue.fail).not.toHaveBeenCalled();

    await worker.runNext();
    expect(queue.fail).toHaveBeenCalledWith(run(ATTEMPTS_MAX), 'FAILED');
  });

  it('reports prints that were given up', async () => {
    queue.cleanUp.mockResolvedValue(2);

    worker.start();
    await settle();

    expect(reportError).toHaveBeenCalledTimes(1);
    expect(reportError).toHaveBeenCalledWith(
      new Error('Gave up prints nobody finished'),
      { operation: 'print-queue' },
    );
  });
});
