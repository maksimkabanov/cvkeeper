import request from 'supertest';

import { useAuthApp } from '../test/auth-app';
import { fullApiDocument } from './api-document';

type Document = {
  paths: Record<string, object>;
  components: { schemas: Record<string, object> };
};

describe('GET /docs-json', () => {
  const auth = useAuthApp();

  const served = async () =>
    (await request(auth.server()).get('/docs-json').expect(200))
      .body as Document;

  it('does not tell anyone that an admin part exists', async () => {
    const document = await served();
    expect(JSON.stringify(document)).not.toMatch(/admin/i);
    // Their names do not say whose they are
    const { schemas } = document.components;
    for (const name of [
      'UsersPageDto',
      'FeedbackPageDto',
      'MarkFeedbackDto',
      'StepsDto',
    ]) {
      expect(schemas).not.toHaveProperty(name);
    }
  });

  it('still describes the public routes with all their schemas', async () => {
    const document = await served();
    expect(document.paths).toHaveProperty(['/api/auth/login']);
    expect(document.paths).toHaveProperty(['/api/auth/me']);
    const refs = JSON.stringify(document).matchAll(/schemas\/(\w+)"/g);
    for (const [, name] of refs) {
      expect(document.components.schemas).toHaveProperty(name);
    }
  });

  it('leaves the admin routes in the document of the API client', () => {
    const { paths } = fullApiDocument(auth.app());
    expect(paths).toHaveProperty(['/api/auth/admin/users']);
  });
});
