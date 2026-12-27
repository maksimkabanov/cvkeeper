import request from 'supertest';

import { cookiesOf, useAuthApp } from '../../../test/auth/auth-app';
import { AccountPlansService } from './account-plans.service';

describe('Plans the person was not told about yet', () => {
  const auth = useAuthApp();
  const { fake } = auth;

  beforeEach(() => {
    // The api, which knows no company and is told the plans
    jest
      .spyOn(globalThis, 'fetch')
      .mockImplementation((url) =>
        Promise.resolve(
          (url as string).endsWith('/internal/company-memberships')
            ? Response.json([])
            : new Response(null, { status: 204 }),
        ),
      );
  });
  afterEach(() => jest.restoreAllMocks());

  const signedIn = async (email: string) => {
    const { id } = await auth.addUser(email);
    const cookies = cookiesOf(await auth.login(email).expect(200)).map(
      (cookie) => cookie.split(';')[0],
    );
    return {
      id,
      newPlans: async () => {
        const { body } = await request(auth.server())
          .get('/api/auth/me')
          .set('Cookie', cookies)
          .expect(200);
        return (body as { newPlans?: { plan: string }[] }).newPlans;
      },
      saw: (body: object) =>
        request(auth.server())
          .post('/api/auth/seen-plan')
          .set('Cookie', cookies)
          .send(body),
    };
  };
  const plans = () => auth.app().get(AccountPlansService);

  it('names a plan until it is seen, and again when it is given anew', async () => {
    const user = await signedIn('gift@example.com');
    expect(await user.newPlans()).toBeUndefined();

    await plans().give(user.id, { plan: 'PLUS' });
    const plus = [{ plan: 'PLUS', endsAt: null }];
    expect(await user.newPlans()).toEqual(plus);
    // Asking alone does not count as reading
    expect(await user.newPlans()).toEqual(plus);

    await user.saw({ plan: 'PLUS', endsAt: null }).expect(204);
    expect(await user.newPlans()).toBeUndefined();

    await plans().give(user.id, { plan: 'PLUS' });
    expect(await user.newPlans()).toEqual(plus);
  });

  it('names one that came after the page was opened', async () => {
    const user = await signedIn('meanwhile@example.com');
    await plans().give(user.id, { plan: 'AI' });

    await user.saw({ plan: 'PLUS', endsAt: null }).expect(204);

    expect(await user.newPlans()).toEqual([{ plan: 'AI', endsAt: null }]);
  });

  it('names a plan extended while the window about it was open', async () => {
    const user = await signedIn('extended@example.com');
    const give = async (count: number) => {
      await plans().give(user.id, {
        plan: 'PLUS',
        duration: { count, unit: 'MONTH' },
      });
      return (await user.newPlans())![0];
    };
    const first = await give(1);
    const second = await give(3);

    await user.saw(first).expect(204);
    expect(await user.newPlans()).toEqual([second]);
    await user.saw(second).expect(204);
    expect(await user.newPlans()).toBeUndefined();
  });

  it('names no plan that has ended', async () => {
    const user = await signedIn('late@example.com');
    await plans().give(user.id, { plan: 'PLUS' });
    fake.accountPlan.rows.find(({ limitsId }) => limitsId === user.id)!.endsAt =
      new Date(Date.now() - 1);
    expect(await user.newPlans()).toBeUndefined();
  });

  it('touches only the plans of who asks', async () => {
    const user = await signedIn('one@example.com');
    const other = await signedIn('two@example.com');
    await plans().give(user.id, { plan: 'PLUS' });
    await other.saw({ plan: 'PLUS', endsAt: null }).expect(204);
    expect(await user.newPlans()).toHaveLength(1);

    await auth.post('seen-plan', { plan: 'PLUS', endsAt: null }).expect(401);
    await user.saw({ plan: 'GOLD', endsAt: null }).expect(400);
    await user.saw({ plan: 'PLUS' }).expect(400);
    await user.saw({ plan: 'PLUS', endsAt: 'soon' }).expect(400);
  });
});
