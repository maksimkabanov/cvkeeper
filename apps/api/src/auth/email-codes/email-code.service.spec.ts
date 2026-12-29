import { reportError } from '@repo/error-reporting';
import { createHash } from 'crypto';

import { createFakePrisma } from '../../../test/auth/fake-prisma';
import { ActiveUser } from '../users';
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
  const codes = new EmailCodeService(prisma);
  /** Issues a code to an account, made when there is none of this id. */
  const issue = async (id: string, purpose: EmailCodePurpose) => {
    const user =
      (await prisma.account.findUnique({ where: { id } })) ??
      (await prisma.account.create({
        data: { id, email: `${id}@example.com`, name: 'Test User' },
      }));
    return codes.issue(user as ActiveUser, purpose, { sentVia: 'OWN' });
  };
  return { fake, codes, issue };
}

/** A code that differs from `code` in its last digit. */
function wrong(code: string) {
  return code.slice(0, 5) + ((Number(code[5]) + 1) % 10);
}

describe('EmailCodeService', () => {
  afterEach(() => jest.useRealTimers());

  it('issues a 6-digit code and stores only its hash', async () => {
    const { fake, issue } = setup();

    const code = await issue(USER, VERIFY_EMAIL);

    expect(code).toMatch(/^\d{6}$/);
    expect(fake.emailCode.rows).toHaveLength(1);
    expect(fake.emailCode.rows[0].codeHash).not.toContain(code);
    expect(fake.emailCode.rows[0].codeHash).toMatch(/^[0-9a-f]{64}$/);
  });

  it('stores a hash that a copy of the database is not enough to guess', async () => {
    const { fake, codes, issue } = setup();
    const code = (await issue(USER, VERIFY_EMAIL)) as string;
    const plain = createHash('sha256')
      .update(`${USER}:${VERIFY_EMAIL}:${code}`)
      .digest('hex');
    expect(fake.emailCode.rows[0].codeHash).not.toBe(plain);

    // It depends on the secret, which is not in the database
    const secret = process.env.JWT_REFRESH_SECRET;
    process.env.JWT_REFRESH_SECRET = 'another-secret-of-the-same-service';
    try {
      expect(await codes.consume(USER, VERIFY_EMAIL, code)).toBe(false);
    } finally {
      process.env.JWT_REFRESH_SECRET = secret;
    }
    expect(await codes.consume(USER, VERIFY_EMAIL, code)).toBe(true);
  });

  it('accepts the right code once', async () => {
    const { codes, issue } = setup();
    const code = (await issue(USER, VERIFY_EMAIL))!;

    expect(await codes.consume(USER, VERIFY_EMAIL, code)).toBe(true);
    expect(await codes.consume(USER, VERIFY_EMAIL, code)).toBe(false);
  });

  it('rejects a wrong code', async () => {
    const { codes, issue } = setup();
    const code = (await issue(USER, VERIFY_EMAIL))!;

    expect(await codes.consume(USER, VERIFY_EMAIL, wrong(code))).toBe(false);
  });

  it('does not accept a code for another purpose or user', async () => {
    const { codes, issue } = setup();
    const code = (await issue(USER, VERIFY_EMAIL))!;

    expect(await codes.consume(USER, RESET_PASSWORD, code)).toBe(false);
    expect(await codes.consume('user-2', VERIFY_EMAIL, code)).toBe(false);
  });

  it.each(['12345', '1234567', 'abcdef', ''])(
    'rejects the malformed code "%s"',
    async (bad) => {
      const { codes, issue } = setup();
      await issue(USER, VERIFY_EMAIL);

      expect(await codes.consume(USER, VERIFY_EMAIL, bad)).toBe(false);
    },
  );

  it(`stops accepting the code after ${EMAIL_CODE_MAX_ATTEMPTS} wrong guesses`, async () => {
    const { codes, issue } = setup();
    const code = (await issue(USER, VERIFY_EMAIL))!;

    for (let i = 0; i < EMAIL_CODE_MAX_ATTEMPTS; i++) {
      expect(await codes.consume(USER, VERIFY_EMAIL, wrong(code))).toBe(false);
    }

    expect(await codes.consume(USER, VERIFY_EMAIL, code)).toBe(false);
  });

  it('accepts the right code after fewer wrong guesses than the limit', async () => {
    const { codes, issue } = setup();
    const code = (await issue(USER, VERIFY_EMAIL))!;

    for (let i = 0; i < EMAIL_CODE_MAX_ATTEMPTS - 1; i++) {
      await codes.consume(USER, VERIFY_EMAIL, wrong(code));
    }

    expect(await codes.consume(USER, VERIFY_EMAIL, code)).toBe(true);
  });

  it('rejects an expired code', async () => {
    jest.useFakeTimers({ now: new Date('2026-12-11T10:00:00Z') });
    const { codes, issue } = setup();
    const code = (await issue(USER, VERIFY_EMAIL))!;

    jest.setSystemTime(Date.now() + EMAIL_CODE_TTL_MS + 1);

    expect(await codes.consume(USER, VERIFY_EMAIL, code)).toBe(false);
  });

  it('sends no new code within the resend cooldown', async () => {
    jest.useFakeTimers({ now: new Date('2026-12-11T10:00:00Z') });
    const { codes, issue } = setup();
    const first = (await issue(USER, VERIFY_EMAIL))!;

    jest.setSystemTime(Date.now() + EMAIL_CODE_RESEND_COOLDOWN_MS - 1);

    expect(await issue(USER, VERIFY_EMAIL)).toBeNull();
    expect(await codes.consume(USER, VERIFY_EMAIL, first)).toBe(true);
  });

  it('cooldown is per purpose', async () => {
    const { issue } = setup();
    await issue(USER, VERIFY_EMAIL);

    expect(await issue(USER, RESET_PASSWORD)).toMatch(/^\d{6}$/);
  });

  describe('daily limits', () => {
    const DAY_MS = 24 * 60 * 60 * 1000;
    const pass = (ms: number) => jest.setSystemTime(Date.now() + ms);

    beforeEach(() => {
      jest.mocked(reportError).mockClear();
      jest.useFakeTimers({ now: new Date('2026-12-11T10:00:00Z') });
    });

    /** Uses up the codes of one user and purpose; returns the last one. */
    async function useUp(issue: ReturnType<typeof setup>['issue']) {
      let last = '';
      for (let i = 0; i < EMAIL_CODES_PER_USER_A_DAY; i++) {
        pass(EMAIL_CODE_RESEND_COOLDOWN_MS);
        last = (await issue(USER, RESET_PASSWORD))!;
        expect(last).toMatch(/^\d{6}$/);
      }
      pass(EMAIL_CODE_RESEND_COOLDOWN_MS);
      return last;
    }

    it('stops the codes of a user, the last one stays valid', async () => {
      const { codes, issue } = setup();
      const last = await useUp(issue);

      expect(await issue(USER, RESET_PASSWORD)).toBeNull();
      expect(await codes.consume(USER, RESET_PASSWORD, last)).toBe(true);
      expect(reportError).not.toHaveBeenCalled();
    });

    it('counts used codes too', async () => {
      const { codes, issue } = setup();
      await codes.consume(USER, RESET_PASSWORD, await useUp(issue));

      expect(await issue(USER, RESET_PASSWORD)).toBeNull();
    });

    it('is per user and purpose, and over after a day', async () => {
      const { issue } = setup();
      await useUp(issue);

      expect(await issue(USER, VERIFY_EMAIL)).toMatch(/^\d{6}$/);
      expect(await issue('user-2', RESET_PASSWORD)).toMatch(/^\d{6}$/);
      pass(DAY_MS);
      expect(await issue(USER, RESET_PASSWORD)).toMatch(/^\d{6}$/);
    });

    it('stops and reports when all users together got too many', async () => {
      const { issue } = setup();
      for (let i = 0; i < EMAIL_CODES_A_DAY; i++) {
        expect(await issue(`many-${i}`, VERIFY_EMAIL)).not.toBeNull();
      }
      expect(reportError).not.toHaveBeenCalled();

      expect(await issue(USER, VERIFY_EMAIL)).toBeNull();
      expect(reportError).toHaveBeenCalledWith(expect.any(Error), {
        operation: 'email-codes-daily-limit',
      });

      pass(DAY_MS);
      expect(await issue(USER, VERIFY_EMAIL)).toMatch(/^\d{6}$/);
    });
  });

  it('a new code replaces the previous one', async () => {
    jest.useFakeTimers({ now: new Date('2026-12-11T10:00:00Z') });
    const { codes, issue } = setup();
    const first = (await issue(USER, VERIFY_EMAIL))!;

    jest.setSystemTime(Date.now() + EMAIL_CODE_RESEND_COOLDOWN_MS);
    let second = (await issue(USER, VERIFY_EMAIL))!;
    // Codes are random: make sure the two differ for this check
    while (second === first) {
      jest.setSystemTime(Date.now() + EMAIL_CODE_RESEND_COOLDOWN_MS);
      second = (await issue(USER, VERIFY_EMAIL))!;
    }

    expect(await codes.consume(USER, VERIFY_EMAIL, first)).toBe(false);
    expect(await codes.consume(USER, VERIFY_EMAIL, second)).toBe(true);
  });
});
