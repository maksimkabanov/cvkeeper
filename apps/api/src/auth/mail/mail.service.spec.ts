import { type AddressInfo, createServer, type Socket } from 'node:net';

import { MailService, readSmtpConfig, SMTP_TIMEOUTS } from './mail.service';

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

describe('MailService', () => {
  const env = process.env;
  const sockets: Socket[] = [];
  const server = createServer((socket) => sockets.push(socket));

  beforeAll(
    () => new Promise<void>((done) => server.listen(0, '127.0.0.1', done)),
  );

  afterAll(async () => {
    process.env = env;
    for (const socket of sockets) socket.destroy();
    await new Promise((done) => server.close(done));
  });

  // Or auth waits for the mail on a deploy until Docker kills it
  it('gives up a server that takes the connection and stays silent', async () => {
    const { port } = server.address() as AddressInfo;
    process.env = {
      ...env,
      OWN_SMTP_HOST: '127.0.0.1',
      OWN_SMTP_PORT: String(port),
    };
    jest.useFakeTimers({ doNotFake: ['nextTick', 'setImmediate'] });
    try {
      const sent = new MailService()
        .send({ to: 'a@example.com', subject: '', text: '', html: '' }, 'OWN')
        .then(
          () => 'sent',
          () => 'given up',
        );
      while (sockets.length === 0) await new Promise(setImmediate);
      // The client learns of the connection a moment after the server
      for (let i = 0; i < 20; i++) await new Promise(setImmediate);
      await jest.advanceTimersByTimeAsync(SMTP_TIMEOUTS.greetingTimeout);

      const later = new Promise((done) => setImmediate(done, 'still waiting'));
      expect(await Promise.race([sent, later])).toBe('given up');
    } finally {
      jest.useRealTimers();
    }
  });
});
