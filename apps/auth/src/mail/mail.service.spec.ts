import { codeEmail } from './code-emails';
import { readSmtpConfig } from './mail.service';

describe('readSmtpConfig', () => {
  it('returns null without SMTP_HOST outside production', () => {
    expect(readSmtpConfig({ NODE_ENV: 'development' })).toBeNull();
    expect(readSmtpConfig({})).toBeNull();
  });

  it('refuses to run without SMTP_HOST in production', () => {
    expect(() => readSmtpConfig({ NODE_ENV: 'production' })).toThrow(
      'SMTP_HOST',
    );
  });

  it('defaults to port 587 with STARTTLS', () => {
    expect(readSmtpConfig({ SMTP_HOST: 'mail.example.com' })).toMatchObject({
      host: 'mail.example.com',
      port: 587,
      secure: false,
      auth: undefined,
    });
  });

  it('uses TLS on port 465', () => {
    expect(
      readSmtpConfig({ SMTP_HOST: 'mail.example.com', SMTP_PORT: '465' }),
    ).toMatchObject({ port: 465, secure: true });
  });

  it('lets SMTP_SECURE override the port default', () => {
    expect(
      readSmtpConfig({
        SMTP_HOST: 'localhost',
        SMTP_PORT: '465',
        SMTP_SECURE: 'false',
      }),
    ).toMatchObject({ secure: false });
  });

  it('passes credentials and the sender address', () => {
    expect(
      readSmtpConfig({
        SMTP_HOST: 'mail.example.com',
        SMTP_USER: 'robot',
        SMTP_PASS: 'secret',
        MAIL_FROM: 'CVKeeper <robot@example.com>',
      }),
    ).toMatchObject({
      auth: { user: 'robot', pass: 'secret' },
      from: 'CVKeeper <robot@example.com>',
    });
  });

  it('refuses a port that is not a number', () => {
    expect(() =>
      readSmtpConfig({ SMTP_HOST: 'mail.example.com', SMTP_PORT: 'abc' }),
    ).toThrow('SMTP_PORT');
  });
});

describe('codeEmail', () => {
  it('carries the code and its lifetime', () => {
    const mail = codeEmail('user@example.com', 'RESET_PASSWORD', '042517', 15);

    expect(mail.to).toBe('user@example.com');
    expect(mail.subject).toContain('password reset');
    expect(mail.text).toContain('042517');
    expect(mail.text).toContain('15 minutes');
  });
});
