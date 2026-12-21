import {
  NotFoundException,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { reportError } from '@repo/error-reporting';
import type { Entitlements } from '../entitlements/entitlements.service';
import type { PrintQueue } from './print-queue';
import type { PrintWorker } from './print-worker';
import { PrintsService } from './prints.service';

jest.mock('@repo/error-reporting', () => ({ reportError: jest.fn() }));

const ACCOUNT = { userId: 'user-a', limitsId: 'user-a' };
const PRINTED = { pdf: Buffer.from('%PDF-'), disposition: 'attachment' };
const state = (status: string, problem?: string) => ({
  id: 'job-1',
  status,
  ...(problem && { problem }),
});

describe('PrintsService', () => {
  const queue = {
    add: jest.fn(),
    find: jest.fn(),
    pdf: jest.fn(),
    dismiss: jest.fn(),
    abandon: jest.fn(),
  };
  const worker = { wake: jest.fn() };
  const service = new PrintsService(
    {} as Entitlements,
    queue as unknown as PrintQueue,
    worker as unknown as PrintWorker,
  );

  beforeEach(() => {
    jest.resetAllMocks();
    queue.add.mockResolvedValue('job-1');
    queue.pdf.mockResolvedValue(PRINTED);
  });

  it('wakes the worker for a new print', async () => {
    queue.find.mockResolvedValue(state('QUEUED'));
    await expect(service.add(ACCOUNT, {})).resolves.toEqual(state('QUEUED'));
    expect(worker.wake).toHaveBeenCalled();
  });

  it('waits until the print is over', async () => {
    queue.find
      .mockResolvedValueOnce(state('RUNNING'))
      .mockResolvedValue(state('DONE'));
    await expect(service.wait('user-a', 'job-1')).resolves.toEqual(
      state('DONE'),
    );
  });

  it('answers with the state when the wait is over', async () => {
    queue.find.mockResolvedValue(state('RUNNING'));
    await expect(service.wait('user-a', 'job-1', 0)).resolves.toEqual(
      state('RUNNING'),
    );
  });

  it('does not know the print of another user', async () => {
    queue.find.mockResolvedValue(undefined);
    queue.pdf.mockResolvedValue(undefined);
    await expect(service.wait('user-b', 'job-1')).rejects.toThrow(
      NotFoundException,
    );
    await expect(service.pdf('user-b', 'job-1')).rejects.toThrow(
      NotFoundException,
    );
  });

  describe('within one request', () => {
    it('gives the PDF and does not keep it', async () => {
      queue.find.mockResolvedValue(state('DONE'));
      await expect(service.print(ACCOUNT, {})).resolves.toBe(PRINTED);
      expect(queue.dismiss).toHaveBeenCalledWith('user-a', 'job-1');
    });

    it('gives up and reports a print that takes too long', async () => {
      queue.find.mockResolvedValue(state('RUNNING'));
      queue.abandon.mockResolvedValue(true);
      await expect(service.print(ACCOUNT, {}, 0)).rejects.toThrow(
        ServiceUnavailableException,
      );
      expect(reportError).toHaveBeenCalledTimes(1);
    });

    it('takes a PDF that came at the last moment', async () => {
      queue.find
        .mockResolvedValueOnce(state('QUEUED'))
        .mockResolvedValueOnce(state('RUNNING'))
        .mockResolvedValue(state('DONE'));
      queue.abandon.mockResolvedValue(false);
      await expect(service.print(ACCOUNT, {}, 0)).resolves.toBe(PRINTED);
      expect(reportError).not.toHaveBeenCalled();
    });

    it('tells a wrong request from a failure', async () => {
      queue.find.mockResolvedValue(state('FAILED', 'REFUSED'));
      await expect(service.print(ACCOUNT, {})).rejects.toThrow(
        UnprocessableEntityException,
      );
      queue.find.mockResolvedValue(state('FAILED', 'FAILED'));
      await expect(service.print(ACCOUNT, {})).rejects.toThrow(
        ServiceUnavailableException,
      );
    });
  });
});
