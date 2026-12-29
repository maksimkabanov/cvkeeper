import { vacancyHash } from './keep-vacancy';

describe('vacancyHash', () => {
  it.each([
    ['spaces around it', '  Developer at Acme \n'],
    ['other line breaks', 'Developer\r\nat\n\nAcme'],
    ['spaces of a web page', 'Developer\u00a0at  Acme'],
  ])('is the same with %s', (_name, text) => {
    expect(vacancyHash(text)).toBe(vacancyHash('Developer at Acme'));
  });

  it('differs for another text', () => {
    expect(vacancyHash('Developer at Acme')).not.toBe(vacancyHash('Developer'));
  });
});
