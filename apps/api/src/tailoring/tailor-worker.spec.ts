import { Logger } from '@nestjs/common';
import { UnpaidModelError } from '../language-model/unpaid';
import { TailoringError } from './resume-tailor';
import { ATTEMPTS_MAX, type TailorQueue } from './tailor-queue';
import { TailorWorker } from './tailor-worker';

const INPUT = {
  profile: { basics: { label: 'Developer' } },
  vacancy: 'Engineer',
  wishes: '',
  language: 'en',
  profileUpdatedAt: '2026-12-24T10:00:00.000Z',
};
const TAILORING = {
  vacancy: { title: 'Engineer', company: '', language: 'en', requirements: [] },
  edits: [],
  notes: [],
};
const job = (attempts = 1) => ({ id: 'a', attempts, input: INPUT });

describe('TailorWorker', () => {
  const queue = {
    claim: jest.fn(),
    succeed: jest.fn(),
    fail: jest.fn(),
    failUnpaid: jest.fn(),
    retry: jest.fn(),
    cleanUp: jest.fn(),
    tookMs: jest.fn(),
  };
  const tailor = {
    enabled: true,
    tailor: jest.fn(),
    word: jest.fn(),
    pick: jest.fn(),
    write: jest.fn(),
  };
  const worker = new TailorWorker(queue as unknown as TailorQueue, tailor);
  let log: jest.SpyInstance;

  beforeEach(() => {
    jest.resetAllMocks();
    log = jest.spyOn(Logger.prototype, 'error').mockImplementation();
    queue.succeed.mockResolvedValue(true);
  });

  afterEach(() => log.mockRestore());

  it('stores the edits', async () => {
    queue.claim.mockResolvedValueOnce(job());
    tailor.tailor.mockResolvedValue(TAILORING);

    await expect(worker.runNext()).resolves.toBe(true);

    expect(queue.succeed).toHaveBeenCalledWith(job(), TAILORING);
    await expect(worker.runNext()).resolves.toBe(false);
  });

  it('does not pay twice for a text that is to blame', async () => {
    queue.claim.mockResolvedValueOnce(job());
    tailor.tailor.mockRejectedValue(new TailoringError('NOT_A_VACANCY'));

    await worker.runNext();

    expect(queue.fail).toHaveBeenCalledWith(job(), 'NOT_A_VACANCY');
    expect(queue.retry).not.toHaveBeenCalled();
    expect(log).not.toHaveBeenCalled();
  });

  it('does not try again while the model is not paid for', async () => {
    queue.claim.mockResolvedValueOnce(job());
    tailor.tailor.mockRejectedValue(new UnpaidModelError());

    await worker.runNext();

    expect(queue.failUnpaid).toHaveBeenCalledWith(job());
    expect(queue.retry).not.toHaveBeenCalled();
  });

  it('tries again when the model fails, but not for ever', async () => {
    tailor.tailor.mockRejectedValue(new Error('overloaded'));
    queue.claim
      .mockResolvedValueOnce(job())
      .mockResolvedValueOnce(job(ATTEMPTS_MAX));

    await worker.runNext();
    expect(queue.retry).toHaveBeenCalledWith(job());
    expect(queue.fail).not.toHaveBeenCalled();

    await worker.runNext();
    expect(queue.fail).toHaveBeenCalledWith(job(ATTEMPTS_MAX), 'FAILED');
  });
});
