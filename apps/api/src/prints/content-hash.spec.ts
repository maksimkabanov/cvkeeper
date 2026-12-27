import { contentHashOf } from './content-hash';

const NOW = new Date('2026-12-27T10:00:00.000Z');
const REQUEST = {
  templateId: 'classic',
  settings: { language: 'en' },
  data: { basics: { name: 'Jane' }, skills: [{ name: 'A' }, { name: 'B' }] },
};
const hash = (request: unknown, now = NOW) => contentHashOf(request, now);

describe('contentHashOf', () => {
  it('does not depend on the order of keys', () => {
    const { data, settings, templateId } = REQUEST;
    const { basics, skills } = data;
    expect(hash({ data: { skills, basics }, settings, templateId })).toBe(
      hash(REQUEST),
    );
  });

  it.each([
    ['template', { ...REQUEST, templateId: 'modern' }],
    ['settings', { ...REQUEST, settings: { language: 'ru' } }],
    ['company', { ...REQUEST, brand: { name: 'Acme' } }],
    [
      'text',
      { ...REQUEST, data: { ...REQUEST.data, basics: { name: 'Ann' } } },
    ],
    [
      'order of a list',
      {
        ...REQUEST,
        data: { ...REQUEST.data, skills: [{ name: 'B' }, { name: 'A' }] },
      },
    ],
  ])('changes with the %s', (_what, request) => {
    expect(hash(request)).not.toBe(hash(REQUEST));
  });

  it('changes with the month, as the length of a current job does', () => {
    expect(hash(REQUEST, new Date('2026-12-31T23:59:59.000Z'))).toBe(
      hash(REQUEST),
    );
    expect(hash(REQUEST, new Date('2027-01-01T00:00:00.000Z'))).not.toBe(
      hash(REQUEST),
    );
  });
});
