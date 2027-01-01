import request from 'supertest';

import { cookiesOf, PASSWORD, useAuthApp } from '../../../test/auth/auth-app';
import { CONTACT_EMAIL } from '../mail/email-layout';
import { MailVia } from '../mail/mail.service';
import type { FeedbackPageDto } from './feedback.dto';
import { FEEDBACK_A_DAY } from './feedback.service';

const HOUR_MS = 60 * 60 * 1000;

describe('Feedback', () => {
  const auth = useAuthApp();
  const { fake } = auth;

  beforeEach(() => fake.feedback.rows.splice(0));

  const message = {
    type: 'BUG',
    text: 'The dates overlap',
    page: '/profiles/:id?view=page',
    viewport: '375x812',
    version: 'v149',
  };

  /** Makes an account and returns its requests with the cookies of a sign-in. */
  const signedIn = async (email: string) => {
    const { id } = await auth.addUser(email);
    const cookies = cookiesOf(await auth.login(email).expect(200)).map(
      (cookie) => cookie.split(';')[0],
    );
    const send = (method: 'get' | 'post' | 'patch', path: string) =>
      request(auth.server())
        [method](`/api/auth/${path}`)
        .set('Cookie', cookies);
    return {
      id,
      get: (path: string) => send('get', path),
      patch: (path: string, body: object) => send('patch', path).send(body),
      post: (path: string, body: object) => send('post', path).send(body),
      write: (body: object = message) =>
        send('post', 'feedback')
          .set('Accept-Language', 'ru')
          .set('User-Agent', 'Test Browser')
          .send(body),
    };
  };

  const admin = async (email: string) => {
    const account = await signedIn(email);
    fake.account.rows.find((row) => row.id === account.id)!.role = 'ADMIN';
    return account;
  };

  const addRow = (data: object) =>
    fake.feedback.create({
      data: { ...message, language: 'en', browser: 'Test Browser', ...data },
    });

  it('leaves out of a message what the database refuses', async () => {
    const user = await signedIn('nul@example.com');
    await user.write({ ...message, text: ' The dates\0 overlap ' }).expect(204);
    expect(fake.feedback.rows).toEqual([
      expect.objectContaining({ text: message.text }),
    ]);
  });

  it('keeps the message with the page, the browser and the language', async () => {
    const user = await signedIn('writes@example.com');
    await user.write().expect(204);

    expect(fake.feedback.rows).toEqual([
      expect.objectContaining({
        ...message,
        userId: user.id,
        language: 'ru',
        browser: 'Test Browser',
        fixedAt: null,
      }),
    ]);
  });

  it('tells us by an email without the text and the person', async () => {
    const user = await signedIn('told@example.com');
    const before = auth.mailTo(CONTACT_EMAIL).length;
    await user.write().expect(204);

    const mails = auth.mailTo(CONTACT_EMAIL).slice(before);
    expect(mails).toHaveLength(1);
    expect(mails[0].text).toContain('/workplace/admin/feedback');
    for (const text of [mails[0].subject, mails[0].text, mails[0].html]) {
      expect(text).not.toContain(message.text);
      expect(text).not.toContain('told@example.com');
    }
  });

  it('is kept when that email cannot be sent', async () => {
    const user = await signedIn('unsent@example.com');
    auth.setFailing(MailVia.OWN, true);
    try {
      await user.write().expect(204);
    } finally {
      auth.setFailing(MailVia.OWN, false);
    }
    expect(fake.feedback.rows).toHaveLength(1);
  });

  it('needs only a text of the person', async () => {
    const user = await signedIn('short@example.com');
    await user
      .write({ ...message, type: undefined, text: '  Hello \n' })
      .expect(204);
    expect(fake.feedback.rows).toEqual([
      expect.objectContaining({ type: 'OTHER', text: 'Hello' }),
    ]);

    await user.write({ ...message, text: ' \n ' }).expect(400);
    await user.write({ ...message, text: 'x'.repeat(2001) }).expect(400);
    await user.write({ ...message, type: 'PRAISE' }).expect(400);
    expect(fake.feedback.rows).toHaveLength(1);
  });

  it('refuses a page with a query of its own or another site', async () => {
    const user = await signedIn('page@example.com');
    for (const page of [
      '/profiles?search=secret',
      'https://example.com/',
      '',
    ]) {
      await user.write({ ...message, page }).expect(400);
    }
    expect(fake.feedback.rows).toEqual([]);
  });

  it('needs a sign-in and an account that is not deleted', async () => {
    await auth.post('feedback', message).expect(401);

    const user = await signedIn('gone@example.com');
    Object.assign(
      fake.account.rows.find((row) => row.id === user.id)!,
      {
        deletedAt: new Date(),
        email: null,
      },
    );
    await user.write().expect(401);
    expect(fake.feedback.rows).toEqual([]);
  });

  describe('daily limit', () => {
    it('refuses one more until the oldest is a day old', async () => {
      const user = await signedIn('often@example.com');
      const other = await signedIn('seldom@example.com');
      const now = Date.now();
      for (let i = 0; i < FEEDBACK_A_DAY; i++) {
        await addRow({
          userId: user.id,
          createdAt: new Date(now - (23 - i) * HOUR_MS),
        });
      }

      const { body } = await user.write().expect(429);
      expect(body).toMatchObject({
        code: 'LIMIT_REACHED',
        metric: 'feedback',
        limit: FEEDBACK_A_DAY,
        availableAt: new Date(now + HOUR_MS).toISOString(),
      });
      await other.write().expect(204);

      fake.feedback.rows[0].createdAt = new Date(now - 25 * HOUR_MS);
      await user.write().expect(204);
    });

    it('does not start anew with a new account of the email', async () => {
      const old = await signedIn('again@example.com');
      for (let i = 0; i < FEEDBACK_A_DAY; i++) {
        await addRow({ userId: old.id });
      }
      await old.post('delete-account', { password: PASSWORD }).expect(200);

      const fresh = await signedIn('again@example.com');
      fake.account.rows.find((row) => row.id === fresh.id)!.limitsId = old.id;
      await fresh.write().expect(429);
    });
  });

  it('forgets what a deleted account wrote', async () => {
    const boss = await admin('boss1@example.com');
    const user = await signedIn('leaves@example.com');
    await user.write().expect(204);
    const [{ id }] = fake.feedback.rows;

    await user.post('delete-account', { password: PASSWORD }).expect(200);

    expect(fake.feedback.rows).toEqual([
      expect.objectContaining({
        text: null,
        page: '',
        browser: '',
        viewport: '',
      }),
    ]);
    const { body } = await boss.get('admin/feedback').expect(200);
    expect(body).toEqual({ items: [], nextCursor: null, open: 0 });
    await boss.patch(`admin/feedback/${id}`, { fixed: true }).expect(404);
  });

  describe('list of the admin', () => {
    it('shows who wrote, newest first, page by page', async () => {
      const boss = await admin('boss2@example.com');
      const user = await signedIn('client@example.com');
      const start = Date.UTC(2026, 0, 1);
      for (const [index, text] of ['first', 'second', 'third'].entries()) {
        await addRow({
          userId: user.id,
          text,
          createdAt: new Date(start + index * 60_000),
        });
      }

      const first = (await boss.get('admin/feedback?limit=2').expect(200)).body;
      expect(first.items).toEqual([
        {
          ...message,
          id: expect.any(String),
          text: 'third',
          language: 'en',
          browser: 'Test Browser',
          createdAt: new Date(start + 120_000).toISOString(),
          fixedAt: null,
          name: 'Test User',
          email: 'client@example.com',
        },
        expect.objectContaining({ text: 'second' }),
      ]);
      expect(first.open).toBe(3);

      const second = (
        await boss
          .get(`admin/feedback?limit=2&cursor=${first.nextCursor}`)
          .expect(200)
      ).body;
      expect(second.items).toEqual([
        expect.objectContaining({ text: 'first' }),
      ]);
      expect(second.nextCursor).toBeNull();
    });

    it('marks feedback as fixed and opens it again', async () => {
      const boss = await admin('boss3@example.com');
      const { id } = await addRow({ userId: boss.id, text: 'broken' });
      await addRow({ userId: boss.id, text: 'other' });
      const texts = async (state: string) => {
        const answer = await boss
          .get(`admin/feedback?state=${state}`)
          .expect(200);
        const { items, open } = answer.body as FeedbackPageDto;
        return [items.map(({ text }) => text), open];
      };

      await boss.patch(`admin/feedback/${id}`, { fixed: true }).expect(204);
      expect(await texts('fixed')).toEqual([['broken'], 1]);
      expect(await texts('open')).toEqual([['other'], 1]);

      const { fixedAt } = fake.feedback.rows[0];
      await boss.patch(`admin/feedback/${id}`, { fixed: true }).expect(204);
      expect(fake.feedback.rows[0].fixedAt).toBe(fixedAt);

      await boss.patch(`admin/feedback/${id}`, { fixed: false }).expect(204);
      expect(await texts('fixed')).toEqual([[], 2]);

      await boss.patch(`admin/feedback/${id}`, { fixed: 'yes' }).expect(400);
      await boss.patch('admin/feedback/none', { fixed: true }).expect(404);
      await boss.get('admin/feedback?state=lost').expect(400);
    });

    it('refuses everyone but an admin', async () => {
      const user = await signedIn('curious@example.com');
      const { id } = await addRow({ userId: user.id });
      await user.get('admin/feedback').expect(403);
      await user.patch(`admin/feedback/${id}`, { fixed: true }).expect(403);
      await auth.get('admin/feedback').expect(401);
      expect(fake.feedback.rows[0].fixedAt).toBeNull();
    });
  });
});
