import { Logger } from '@nestjs/common';
import { UnpaidModelError } from '../language-model/unpaid';
import { TailoringError } from './resume-tailor';
import { ATTEMPTS_MAX } from './tailor-queue';
import type { PickQueue } from './pick-queue';
import { PickWorker } from './pick-worker';

describe('PickWorker', () => {
  const queue = {
    claim: jest.fn(),
    succeed: jest.fn(),
    fail: jest.fn(),
    failUnpaid: jest.fn(),
    retry: jest.fn(),
  };
  const tailor = {
    enabled: true,
    tailor: jest.fn(),
    word: jest.fn(),
    pick: jest.fn(),
    write: jest.fn(),
  };
  const worker = new PickWorker(queue as unknown as PickQueue, tailor);

  beforeEach(() => {
    jest.resetAllMocks();
    jest.spyOn(Logger.prototype, 'error').mockImplementation();
  });
  afterEach(() => jest.restoreAllMocks());

  it.each([
    ['a refusal of the texts', new TailoringError('REFUSED'), 1, 'fail'],
    ['an unpaid model', new UnpaidModelError(), 1, 'failUnpaid'],
    ['a first failure', new Error('overloaded'), 1, 'retry'],
    ['the last failure', new Error('overloaded'), ATTEMPTS_MAX, 'fail'],
  ] as const)('after %s', async (_name, error, attempts, outcome) => {
    queue.claim.mockResolvedValueOnce({ id: 'a', attempts, input: {} });
    tailor.pick.mockRejectedValue(error);

    await expect(worker.runNext()).resolves.toBe(true);

    for (const end of ['fail', 'failUnpaid', 'retry', 'succeed'] as const) {
      expect(queue[end]).toHaveBeenCalledTimes(end === outcome ? 1 : 0);
    }
  });
});
