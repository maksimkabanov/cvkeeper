import { readGoogleConfig } from './google.client';

describe('readGoogleConfig', () => {
  it('is off without a key', () => {
    expect(readGoogleConfig({ GOOGLE_CLIENT_ID: ' ' })).toBeNull();
  });

  it.each([{ GOOGLE_CLIENT_ID: 'id' }, { GOOGLE_CLIENT_SECRET: 'secret' }])(
    'stops the service with half a key: %j',
    (env) => {
      expect(() => readGoogleConfig(env)).toThrow(/both/);
    },
  );
});
