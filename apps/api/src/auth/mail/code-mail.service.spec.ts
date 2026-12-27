import { Logger } from '@nestjs/common';
import { reportError } from '@repo/error-reporting';
import {
  EmailCodePurpose,
  EmailCodeService,
} from '../email-codes/email-code.service';
import { Role } from '../../generated/client';
import {
  CodeMailService,
  RESEND_PAUSE_MS,
  RESEND_WAIT_MS,
} from './code-mail.service';
import { MailService } from './mail.service';

jest.mock('@repo/error-reporting', () => ({
  flushErrorReports: jest.fn(),
  reportError: jest.fn(),
}));

const user = {
  id: 'user-1',
  email: 'user@example.com',
  name: 'Test User',
  passwordHash: 'hash',
  googleSub: null,
  emailVerified: null,
  deletedAt: null,
  emailHash: null,
  limitsId: null,
  emailChangedAt: null,
  sharingBlockedAt: null,
  features: [],
  companyId: null,
  employeeId: null,
  deactivatedAt: null,
  role: Role.USER,
  createdAt: new Date(),
  updatedAt: new Date(),
};

function setup(code: string | null, send: jest.Mock) {
  const emailCodes = {
    issue: jest.fn().mockResolvedValue(code),
    resendCodesLeft: jest.fn().mockResolvedValue(true),
  };
  const service = new CodeMailService(
    emailCodes as unknown as EmailCodeService,
    { send } as unknown as MailService,
  );
  return { service, emailCodes };
}

describe('CodeMailService', () => {
  afterEach(() => jest.restoreAllMocks());

  it('emails a freshly issued code to the user', async () => {
    const send = jest.fn().mockResolvedValue(undefined);
    const { service, emailCodes } = setup('123456', send);

    await service.sendCode(user, EmailCodePurpose.VERIFY_EMAIL, 'en');

    expect(emailCodes.issue).toHaveBeenCalledWith(
      user,
      EmailCodePurpose.VERIFY_EMAIL,
      { sentVia: 'RESEND' },
    );
    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({
        to: user.email,
        text: expect.stringContaining('123456') as unknown,
      }),
      'RESEND',
    );
  });

  it('sends nothing within the resend cooldown', async () => {
    const send = jest.fn();
    const { service } = setup(null, send);

    await service.sendCode(user, EmailCodePurpose.RESET_PASSWORD, 'en');

    expect(send).not.toHaveBeenCalled();
  });

  it('does not wait for the mail server', async () => {
    const send = jest.fn(() => new Promise<void>(() => undefined));
    const { service } = setup('123456', send);

    await service.sendCode(user, EmailCodePurpose.RESET_PASSWORD, 'en');

    expect(send).toHaveBeenCalled();
  });

  it('lets mail in progress go out before the service stops', async () => {
    let finish = () => {};
    const send = jest.fn(
      () => new Promise<void>((resolve) => (finish = resolve)),
    );
    const { service } = setup('123456', send);
    await service.sendCode(user, EmailCodePurpose.VERIFY_EMAIL, 'en');

    const stopped = jest.fn();
    const stopping = service.onApplicationShutdown().then(stopped);
    await new Promise((resolve) => setImmediate(resolve));
    expect(stopped).not.toHaveBeenCalled();

    finish();
    await stopping;
    expect(stopped).toHaveBeenCalled();
  });

  it('waits for Resend at most RESEND_WAIT_MS, then tells to look in spam', async () => {
    jest.useFakeTimers();
    try {
      const send = jest.fn(() => new Promise<void>(() => undefined));
      const { service } = setup('123456', send);

      const result = service.sendCode(
        user,
        EmailCodePurpose.VERIFY_EMAIL,
        'en',
        {
          wait: true,
        },
      );
      await jest.advanceTimersByTimeAsync(RESEND_WAIT_MS);

      await expect(result).resolves.toEqual({ sent: true, checkSpam: true });
    } finally {
      jest.useRealTimers();
    }
  });

  it('asks Resend again once the pause after its failure is over', async () => {
    jest.useFakeTimers({ doNotFake: ['setImmediate'] });
    try {
      const send = jest
        .fn()
        .mockRejectedValueOnce(new Error('Resend down'))
        .mockResolvedValue(undefined);
      const { service } = setup('123456', send);
      jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
      const via = () => (send.mock.calls.at(-1) as unknown[])[1];

      await service.sendCode(user, EmailCodePurpose.VERIFY_EMAIL, 'en', {
        wait: true,
      });
      expect(send.mock.calls.map((call: unknown[]) => call[1])).toEqual([
        'RESEND',
        'OWN',
      ]);
      expect(reportError).toHaveBeenCalledWith(expect.any(Error), {
        operation: 'send-mail-resend',
      });

      await service.sendCode(user, EmailCodePurpose.VERIFY_EMAIL, 'en');
      expect(via()).toBe('OWN');

      jest.advanceTimersByTime(RESEND_PAUSE_MS);
      await service.sendCode(user, EmailCodePurpose.VERIFY_EMAIL, 'en');
      expect(via()).toBe('RESEND');
    } finally {
      jest.useRealTimers();
    }
  });

  it('logs and reports a mail failure instead of throwing', async () => {
    const send = jest.fn().mockRejectedValue(new Error('SMTP down'));
    const { service } = setup('123456', send);
    const logError = jest
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => undefined);

    await expect(
      service.sendCode(user, EmailCodePurpose.RESET_PASSWORD, 'en'),
    ).resolves.toEqual({ sent: true, checkSpam: true });
    await new Promise((resolve) => setImmediate(resolve));
    expect(logError).toHaveBeenCalled();
    expect(reportError).toHaveBeenCalledWith(expect.any(Error), {
      operation: 'send-mail',
    });
  });
});
