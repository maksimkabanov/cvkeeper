import { reportError } from '@repo/error-reporting';
import {
  EmailCodePurpose,
  EmailCodeService,
} from '../email-codes/email-code.service';
import { Role } from '../generated/client';
import { CodeMailService } from './code-mail.service';
import { MailService } from './mail.service';

jest.mock('@repo/error-reporting', () => ({ reportError: jest.fn() }));

const user = {
  id: 'user-1',
  email: 'user@example.com',
  name: 'Test User',
  passwordHash: 'hash',
  emailVerified: null,
  deletedAt: null,
  emailHash: null,
  limitsId: null,
  emailChangedAt: null,
  role: Role.USER,
  createdAt: new Date(),
  updatedAt: new Date(),
};

function setup(code: string | null, send: jest.Mock) {
  const emailCodes = { issue: jest.fn().mockResolvedValue(code) };
  const service = new CodeMailService(
    emailCodes as unknown as EmailCodeService,
    { send } as unknown as MailService,
  );
  return { service, emailCodes };
}

describe('CodeMailService', () => {
  it('emails a freshly issued code to the user', async () => {
    const send = jest.fn().mockResolvedValue(undefined);
    const { service, emailCodes } = setup('123456', send);

    await service.sendCode(user, EmailCodePurpose.VERIFY_EMAIL);

    expect(emailCodes.issue).toHaveBeenCalledWith(
      user.id,
      EmailCodePurpose.VERIFY_EMAIL,
    );
    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({
        to: user.email,
        text: expect.stringContaining('123456') as unknown,
      }),
    );
  });

  it('sends nothing within the resend cooldown', async () => {
    const send = jest.fn();
    const { service } = setup(null, send);

    await service.sendCode(user, EmailCodePurpose.RESET_PASSWORD);

    expect(send).not.toHaveBeenCalled();
  });

  it('does not wait for the mail server', async () => {
    const send = jest.fn(() => new Promise<void>(() => undefined));
    const { service } = setup('123456', send);

    await service.sendCode(user, EmailCodePurpose.RESET_PASSWORD);

    expect(send).toHaveBeenCalled();
  });

  it('lets mail in progress go out before the service stops', async () => {
    let finish = () => {};
    const send = jest.fn(
      () => new Promise<void>((resolve) => (finish = resolve)),
    );
    const { service } = setup('123456', send);
    await service.sendCode(user, EmailCodePurpose.VERIFY_EMAIL);

    const stopped = jest.fn();
    const stopping = service.onApplicationShutdown().then(stopped);
    await new Promise((resolve) => setImmediate(resolve));
    expect(stopped).not.toHaveBeenCalled();

    finish();
    await stopping;
    expect(stopped).toHaveBeenCalled();
  });

  it('logs and reports a mail failure instead of throwing', async () => {
    const send = jest.fn().mockRejectedValue(new Error('SMTP down'));
    const { service } = setup('123456', send);
    const logError = jest
      .spyOn(service['logger'], 'error')
      .mockImplementation(() => undefined);

    await expect(
      service.sendCode(user, EmailCodePurpose.VERIFY_EMAIL),
    ).resolves.toBeUndefined();
    await new Promise((resolve) => setImmediate(resolve));
    expect(logError).toHaveBeenCalled();
    expect(reportError).toHaveBeenCalledWith(expect.any(Error), {
      operation: 'send-mail',
    });
  });
});
