import request from 'supertest';

import { cookiesOf, useAuthApp } from '../../../test/auth/auth-app';
import { CONTACT_EMAIL } from '../mail/email-layout';
import { MailVia } from '../mail/mail.service';
import type { BusinessRequestsPageDto } from './business-requests.dto';
import { BUSINESS_REQUESTS_A_DAY } from './business-requests.service';

const HOUR_MS = 60 * 60 * 1000;

const REQUEST = {
  name: 'Ann Lee',
  email: 'ann@agency.example',
  company: 'Agency',
  website: 'agency.example',
  position: 'Head of delivery',
  plan: 'COMPANY_100',
  tasks: ['ONE_STYLE', 'CLIENT_OFFERS'],
  comment: 'About 40 resumes a month',
};

describe('Requests of companies', () => {
  const auth = useAuthApp();
  const { fake, post, mailTo } = auth;

  beforeEach(() => fake.businessRequest.rows.splice(0));
  afterEach(() => auth.setFailing(MailVia.OWN, false));

  const send = (body: object = REQUEST, language = 'es') =>
    post('business-requests', body, { language });

  it('keeps what was asked, at the price of the day, without an account', async () => {
    await send({ ...REQUEST, email: ' Ann@Agency.example ' }).expect(204);

    expect(fake.businessRequest.rows).toEqual([
      expect.objectContaining({
        ...REQUEST,
        priceCents: 8900,
        language: 'es',
        answeredAt: null,
      }),
    ]);
  });

  it('needs only a name, an email and a company', async () => {
    const { name, email, company } = REQUEST;
    await send({ name, email, company, website: ' ', comment: '' }).expect(204);

    expect(fake.businessRequest.rows).toEqual([
      expect.objectContaining({
        name,
        website: null,
        position: null,
        plan: null,
        priceCents: null,
        tasks: [],
        comment: null,
      }),
    ]);
  });

  it.each([
    ['no name', { name: ' ' }],
    ['no email', { email: 'ann' }],
    ['no company', { company: undefined }],
    ['a plan of a person', { plan: 'PLUS' }],
    ['an unknown task', { tasks: ['SPAM'] }],
    ['one task many times', { tasks: ['OTHER', 'OTHER'] }],
    ['a comment without an end', { comment: 'x'.repeat(2001) }],
    ['a field of the admin', { answeredAt: new Date() }],
  ])('refuses %s', async (_case, change) => {
    await send({ ...REQUEST, ...change }).expect(400);
    expect(fake.businessRequest.rows).toEqual([]);
  });

  it('tells us by an email that names nobody', async () => {
    const before = mailTo(CONTACT_EMAIL).length;
    await send().expect(204);

    const mails = mailTo(CONTACT_EMAIL).slice(before);
    expect(mails).toHaveLength(1);
    expect(mails[0].text).toContain('/workplace/admin/business-requests');
    for (const text of [mails[0].subject, mails[0].text, mails[0].html]) {
      expect(text).not.toContain(REQUEST.name);
      expect(text).not.toContain(REQUEST.email);
    }
  });

  it('is kept when that email cannot be sent', async () => {
    auth.setFailing(MailVia.OWN, true);
    await send().expect(204);
    expect(fake.businessRequest.rows).toHaveLength(1);
  });

  it('takes so many in a day and no more', async () => {
    const now = Date.now();
    for (let i = 0; i < BUSINESS_REQUESTS_A_DAY; i++) {
      await fake.businessRequest.create({
        data: { ...REQUEST, createdAt: new Date(now - HOUR_MS) },
      });
    }
    const { body } = await send().expect(503);
    expect(body).toMatchObject({
      code: 'SERVICE_LIMIT_REACHED',
      availableAt: new Date(now + 23 * HOUR_MS).toISOString(),
    });

    fake.businessRequest.rows[0].createdAt = new Date(now - 25 * HOUR_MS);
    await send().expect(204);
  });

  describe('for the admin', () => {
    const signedIn = async (email: string, role = 'USER') => {
      const { id } = await auth.addUser(email);
      fake.account.rows.find((row) => row.id === id)!.role = role;
      const cookies = cookiesOf(await auth.login(email).expect(200)).map(
        (cookie) => cookie.split(';')[0],
      );
      return (method: 'get' | 'patch' | 'delete', path = '') =>
        request(auth.server())
          [method](`/api/auth/admin/business-requests${path}`)
          .set('Cookie', cookies);
    };

    it('lists, marks and deletes them', async () => {
      const boss = await signedIn('boss@example.com', 'ADMIN');
      const start = Date.UTC(2026, 0, 1);
      for (const [index, company] of ['First', 'Second'].entries()) {
        await fake.businessRequest.create({
          data: {
            ...REQUEST,
            company,
            createdAt: new Date(start + index * HOUR_MS),
          },
        });
      }
      const companies = async (query = '') => {
        const { body } = await boss('get', query).expect(200);
        const { items, waiting } = body as BusinessRequestsPageDto;
        return [items.map(({ company }) => company), waiting];
      };
      const [{ id }] = fake.businessRequest.rows;

      expect(await companies()).toEqual([['Second', 'First'], 2]);
      expect(await companies('?limit=1')).toEqual([['Second'], 2]);

      await boss('patch', `/${id}`).send({ answered: true }).expect(204);
      expect(await companies('?state=waiting')).toEqual([['Second'], 1]);
      expect(await companies('?state=answered')).toEqual([['First'], 1]);

      await boss('patch', `/${id}`).send({ answered: false }).expect(204);
      expect(await companies('?state=answered')).toEqual([[], 2]);

      await boss('delete', `/${id}`).expect(204);
      await boss('delete', `/${id}`).expect(204);
      expect(await companies()).toEqual([['Second'], 1]);
      await boss('patch', `/${id}`).send({ answered: true }).expect(404);
    });

    it('refuses everyone else', async () => {
      const user = await signedIn('curious@example.com');
      await send().expect(204);
      const [{ id }] = fake.businessRequest.rows;

      await user('get').expect(403);
      await user('patch', `/${id}`).send({ answered: true }).expect(403);
      await user('delete', `/${id}`).expect(403);
      await auth.get('admin/business-requests').expect(401);
      expect(fake.businessRequest.rows).toHaveLength(1);
    });
  });
});

describe('Requests of companies with the captcha on', () => {
  const { fake, post } = useAuthApp({
    env: { TURNSTILE_SITE_KEY: 'site-key', TURNSTILE_SECRET_KEY: 'secret-key' },
  });

  it('takes none without a valid token', async () => {
    const fetchMock = jest.spyOn(globalThis, 'fetch');
    await post('business-requests', REQUEST).expect(403);
    expect(fake.businessRequest.rows).toEqual([]);

    fetchMock.mockResolvedValueOnce(Response.json({ success: true }));
    await post('business-requests', {
      ...REQUEST,
      captchaToken: 'valid',
    }).expect(204);
    expect(fake.businessRequest.rows).toHaveLength(1);
    fetchMock.mockRestore();
  });
});
