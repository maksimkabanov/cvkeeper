import { reportError } from '@repo/error-reporting';

import { createFakePrisma } from '../../test/fake-prisma';
import {
  EMAIL_CODE_MAX_ATTEMPTS,
  EMAIL_CODE_RESEND_COOLDOWN_MS,
  EMAIL_CODE_TTL_MS,
  EMAIL_CODES_A_DAY,
  EMAIL_CODES_PER_USER_A_DAY,
  EmailCodePurpose,
  EmailCodeService,
} from './email-code.service';

jest.mock('@repo/error-reporting', () => ({ reportError: jest.fn() }));

const USER = 'user-1';
const { VERIFY_EMAIL, RESET_PASSWORD } = EmailCodePurpose;

function setup() {
  const { fake, prisma } = createFakePrisma();
  return { fake, codes: new EmailCodeService(prisma) };
}

/** A code that differs from `code` in its last digit. */
function wrong(code: string) {
  return code.slice(0, 5) + ((Number(code[5]) + 1) % 10);
}

describe('EmailCodeService', () => {
  afterEach(() => jest.useRealTimers());

  it('issues a 6-digit code and stores only its hash', async () => {
    const { fake, codes } = setup();

    const code = await codes.issue(USER, VERIFY_EMAIL, { sentVia: 'OWN' });

    expect(code).toMatch(/^\d{6}$/);
    expect(fake.emailCode.rows).toHaveLength(1);
    expect(fake.emailCode.rows[0].codeHash).not.toContain(code);
    expect(fake.emailCode.rows[0].codeHash).toMatch(/^[0-9a-f]{64}$/);
  });

  it('accepts the right code once', async () => {
    const { codes } = setup();
    const code = (await codes.issue(USER, VERIFY_EMAIL, { sentVia: 'OWN' }))!;

    expect(await codes.consume(USER, VERIFY_EMAIL, code)).toBe(true);
    expect(await codes.consume(USER, VERIFY_EMAIL, code)).toBe(false);
  });

  it('rejects a wrong code', async () => {
    const { codes } = setup();
    const code = (await codes.issue(USER, VERIFY_EMAIL, { sentVia: 'OWN' }))!;

    expect(await codes.consume(USER, VERIFY_EMAIL, wrong(code))).toBe(false);
  });

  it('does not accept a code for another purpose or user', async () => {
    const { codes } = setup();
    const code = (await codes.issue(USER, VERIFY_EMAIL, { sentVia: 'OWN' }))!;

    expect(await codes.consume(USER, RESET_PASSWORD, code)).toBe(false);
    expect(await codes.consume('user-2', VERIFY_EMAIL, code)).toBe(false);
  });

  it.each(['12345', '1234567', 'abcdef', ''])(
    'rejects the malformed code "%s"',
    async (bad) => {
      const { codes } = setup();
      await codes.issue(USER, VERIFY_EMAIL, { sentVia: 'OWN' });

      expect(await codes.consume(USER, VERIFY_EMAIL, bad)).toBe(false);
    },
  );

  it(`stops accepting the code after ${EMAIL_CODE_MAX_ATTEMPTS} wrong guesses`, async () => {
    const { codes } = setup();
    const code = (await codes.issue(USER, VERIFY_EMAIL, { sentVia: 'OWN' }))!;

    for (let i = 0; i < EMAIL_CODE_MAX_ATTEMPTS; i++) {
      expect(await codes.consume(USER, VERIFY_EMAIL, wrong(code))).toBe(false);
    }

    expect(await codes.consume(USER, VERIFY_EMAIL, code)).toBe(false);
  });

  it('accepts the right code after fewer wrong guesses than the limit', async () => {
    const { codes } = setup();
    const code = (await codes.issue(USER, VERIFY_EMAIL, { sentVia: 'OWN' }))!;

    for (let i = 0; i < EMAIL_CODE_MAX_ATTEMPTS - 1; i++) {
      await codes.consume(USER, VERIFY_EMAIL, wrong(code));
    }

    expect(await codes.consume(USER, VERIFY_EMAIL, code)).toBe(true);
  });

  it('rejects an expired code', async () => {
    jest.useFakeTimers({ now: new Date('2026-12-11T10:00:00Z') });
    const { codes } = setup();
    const code = (await codes.issue(USER, VERIFY_EMAIL, { sentVia: 'OWN' }))!;

    jest.setSystemTime(Date.now() + EMAIL_CODE_TTL_MS + 1);

    expect(await codes.consume(USER, VERIFY_EMAIL, code)).toBe(false);
  });

  it('sends no new code within the resend cooldown', async () => {
    jest.useFakeTimers({ now: new Date('2026-12-11T10:00:00Z') });
    const { codes } = setup();
    const first = (await codes.issue(USER, VERIFY_EMAIL, { sentVia: 'OWN' }))!;

    jest.setSystemTime(Date.now() + EMAIL_CODE_RESEND_COOLDOWN_MS - 1);

    expect(
      await codes.issue(USER, VERIFY_EMAIL, { sentVia: 'OWN' }),
    ).toBeNull();
    expect(await codes.consume(USER, VERIFY_EMAIL, first)).toBe(true);
  });

  it('cooldown is per purpose', async () => {
    const { codes } = setup();
    await codes.issue(USER, VERIFY_EMAIL, { sentVia: 'OWN' });

    expect(await codes.issue(USER, RESET_PASSWORD, { sentVia: 'OWN' })).toMatch(
      /^\d{6}$/,
    );
  });

  describe('daily limits', () => {
    const DAY_MS = 24 * 60 * 60 * 1000;
    const pass = (ms: number) => jest.setSystemTime(Date.now() + ms);

    beforeEach(() => {
      jest.mocked(reportError).mockClear();
      jest.useFakeTimers({ now: new Date('2026-12-11T10:00:00Z') });
    });

    /** Uses up the codes of one user and purpose; returns the last one. */
    async function useUp(codes: EmailCodeService) {
      let last = '';
      for (let i = 0; i < EMAIL_CODES_PER_USER_A_DAY; i++) {
        pass(EMAIL_CODE_RESEND_COOLDOWN_MS);
        last = (await codes.issue(USER, RESET_PASSWORD, { sentVia: 'OWN' }))!;
        expect(last).toMatch(/^\d{6}$/);
      }
      pass(EMAIL_CODE_RESEND_COOLDOWN_MS);
      return last;
    }

    it('stops the codes of a user, the last one stays valid', async () => {
      const { codes } = setup();
      const last = await useUp(codes);

      expect(
        await codes.issue(USER, RESET_PASSWORD, { sentVia: 'OWN' }),
      ).toBeNull();
      expect(await codes.consume(USER, RESET_PASSWORD, last)).toBe(true);
      expect(reportError).not.toHaveBeenCalled();
    });

    it('counts used codes too', async () => {
      const { codes } = setup();
      await codes.consume(USER, RESET_PASSWORD, await useUp(codes));

      expect(
        await codes.issue(USER, RESET_PASSWORD, { sentVia: 'OWN' }),
      ).toBeNull();
    });

    it('is per user and purpose, and over after a day', async () => {
      const { codes } = setup();
      await useUp(codes);

      expect(await codes.issue(USER, VERIFY_EMAIL, { sentVia: 'OWN' })).toMatch(
        /^\d{6}$/,
      );
      expect(
        await codes.issue('user-2', RESET_PASSWORD, { sentVia: 'OWN' }),
      ).toMatch(/^\d{6}$/);
      pass(DAY_MS);
      expect(
        await codes.issue(USER, RESET_PASSWORD, { sentVia: 'OWN' }),
      ).toMatch(/^\d{6}$/);
    });

    it('stops and reports when all users together got too many', async () => {
      const { codes } = setup();
      for (let i = 0; i < EMAIL_CODES_A_DAY; i++) {
        expect(
          await codes.issue(`many-${i}`, VERIFY_EMAIL, { sentVia: 'OWN' }),
        ).not.toBeNull();
      }
      expect(reportError).not.toHaveBeenCalled();

      expect(
        await codes.issue(USER, VERIFY_EMAIL, { sentVia: 'OWN' }),
      ).toBeNull();
      expect(reportError).toHaveBeenCalledWith(expect.any(Error), {
        operation: 'email-codes-daily-limit',
      });

      pass(DAY_MS);
      expect(await codes.issue(USER, VERIFY_EMAIL, { sentVia: 'OWN' })).toMatch(
        /^\d{6}$/,
      );
    });
  });

  it('a new code replaces the previous one', async () => {
    jest.useFakeTimers({ now: new Date('2026-12-11T10:00:00Z') });
    const { codes } = setup();
    const first = (await codes.issue(USER, VERIFY_EMAIL, { sentVia: 'OWN' }))!;

    jest.setSystemTime(Date.now() + EMAIL_CODE_RESEND_COOLDOWN_MS);
    let second = (await codes.issue(USER, VERIFY_EMAIL, { sentVia: 'OWN' }))!;
    // Codes are random: make sure the two differ for this check
    while (second === first) {
      jest.setSystemTime(Date.now() + EMAIL_CODE_RESEND_COOLDOWN_MS);
      second = (await codes.issue(USER, VERIFY_EMAIL, { sentVia: 'OWN' }))!;
    }

    expect(await codes.consume(USER, VERIFY_EMAIL, first)).toBe(false);
    expect(await codes.consume(USER, VERIFY_EMAIL, second)).toBe(true);
  });
});
