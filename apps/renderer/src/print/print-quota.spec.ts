import { PrintQuota } from './print-quota';
import { TooManyPrintsException } from './too-many-prints';

const MINUTE = 60_000;

describe('PrintQuota', () => {
  beforeEach(() => jest.useFakeTimers({ now: 0 }));
  afterEach(() => jest.useRealTimers());

  /** The refusal of the next print, or undefined when it is allowed. */
  const refusal = (quota: PrintQuota, userId: string) => {
    try {
      quota.take(userId);
      return undefined;
    } catch (error) {
      return error as TooManyPrintsException;
    }
  };

  it('refuses a print over the limit until the oldest one is an hour old', () => {
    const quota = new PrintQuota(2, 60 * MINUTE);
    quota.take('a');
    jest.setSystemTime(10 * MINUTE);
    quota.take('a');
    jest.setSystemTime(20 * MINUTE);

    const refused = refusal(quota, 'a');
    expect(refused).toBeInstanceOf(TooManyPrintsException);
    expect(refused?.getStatus()).toBe(429);
    expect(refused?.retryAfterSeconds).toBe(40 * 60);

    jest.setSystemTime(60 * MINUTE);
    expect(refusal(quota, 'a')).toBeUndefined();
    expect(refusal(quota, 'a')?.retryAfterSeconds).toBe(10 * 60);
  });

  it('counts every user apart', () => {
    const quota = new PrintQuota(1, 60 * MINUTE);
    quota.take('a');
    expect(refusal(quota, 'b')).toBeUndefined();
    expect(refusal(quota, 'a')).toBeDefined();
  });

  it('does not count a print that was taken back', () => {
    const quota = new PrintQuota(1, 60 * MINUTE);
    quota.take('a')();
    expect(refusal(quota, 'a')).toBeUndefined();
  });
});
