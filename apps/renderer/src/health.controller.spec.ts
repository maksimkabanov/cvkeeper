import { HealthController } from './health.controller';

describe('HealthController', () => {
  it('reports that the service is up', () => {
    expect(new HealthController().health()).toEqual({ status: 'ok' });
  });
});
