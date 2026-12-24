import { statfs } from 'node:fs/promises';
import { Logger } from '@nestjs/common';
import { reportError } from '@repo/error-reporting';
import { DiskSpaceWatch } from './disk-space';

jest.mock('node:fs/promises', () => ({ statfs: jest.fn() }));
jest.mock('@repo/error-reporting', () => ({ reportError: jest.fn() }));

describe('DiskSpaceWatch', () => {
  const reports = () =>
    (reportError as jest.Mock).mock.calls.map(
      ([{ name, message }]: [Error]) => `${name}: ${message}`,
    );

  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(Logger.prototype, 'warn').mockImplementation();
    jest.spyOn(Logger.prototype, 'error').mockImplementation();
  });

  // 1000 blocks, 50 of them reserved for root: 950 count
  it.each([
    { bavail: 200, expected: [] },
    {
      bavail: 180,
      expected: ['DiskSpaceLow: Less than 20% of the disk is free'],
    },
    {
      bavail: 90,
      expected: ['DiskAlmostFull: Less than 10% of the disk is free'],
    },
    {
      bavail: 0,
      expected: ['DiskAlmostFull: Less than 10% of the disk is free'],
    },
  ])('reports $expected with $bavail blocks left', async (disk) => {
    const { bavail, expected } = disk;
    jest
      .mocked(statfs)
      .mockResolvedValue({ blocks: 1000, bfree: bavail + 50, bavail } as never);

    await new DiskSpaceWatch().check();

    expect(reports()).toEqual(expected);
  });

  it('reports that it cannot look', async () => {
    jest.mocked(statfs).mockRejectedValue(new Error('EIO'));

    await expect(new DiskSpaceWatch().check()).resolves.toBeUndefined();

    expect(reports()).toEqual(['Error: EIO']);
  });
});
