import { readSmtpConfig } from './mail.service';

const HOST = { SMTP_HOST: 'mail.example.com' };
const OWN = { OWN_SMTP_HOST: 'postfix' };
const FROM = { MAIL_FROM: 'A <a@example.com>' };

describe('readSmtpConfig', () => {
  it.each([{}, { NODE_ENV: 'development' }])('is off with %j', (env) => {
    expect(readSmtpConfig(env)).toBeNull();
  });

  it.each([
    [
      'port 587 with STARTTLS by default',
      HOST,
      { host: 'mail.example.com', port: 587, secure: false, auth: undefined },
    ],
    [
      'TLS on port 465',
      { ...HOST, SMTP_PORT: '465' },
      { port: 465, secure: true },
    ],
    [
      'SMTP_SECURE over the default of the port',
      { ...HOST, SMTP_PORT: '465', SMTP_SECURE: 'false' },
      { port: 465, secure: false },
    ],
    [
      'the credentials and the sender',
      { ...HOST, ...FROM, SMTP_USER: 'robot', SMTP_PASS: 'secret' },
      { auth: { user: 'robot', pass: 'secret' }, from: 'A <a@example.com>' },
    ],
  ])('uses %s', (_name, env, expected) => {
    expect(readSmtpConfig(env)).toMatchObject(expected);
  });

  it.each([
    [
      'its own variables',
      { ...HOST, ...OWN, OWN_SMTP_PORT: '587' },
      { host: 'postfix', port: 587, secure: false },
    ],
    ['the common sender', { ...OWN, ...FROM }, { from: 'A <a@example.com>' }],
    [
      'its own sender when there is one',
      { ...OWN, ...FROM, OWN_MAIL_FROM: 'B <b@example.com>' },
      { from: 'B <b@example.com>' },
    ],
  ])('uses for the own server %s', (_name, env, expected) => {
    expect(readSmtpConfig(env, 'OWN')).toMatchObject(expected);
  });

  it.each([
    ['SMTP_HOST in production', { NODE_ENV: 'production' }, undefined],
    ['OWN_SMTP_HOST in production', { NODE_ENV: 'production', ...HOST }, 'OWN'],
    ['SMTP_PORT as a number', { ...HOST, SMTP_PORT: 'abc' }, undefined],
  ] as const)('requires %s', (name, env, server) => {
    expect(() => readSmtpConfig(env, server)).toThrow(name.split(' ')[0]);
  });
});
