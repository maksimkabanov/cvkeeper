import { LINKS_MAX, withLinksOfFile } from './file-links';

const pdf = (...links: string[]) =>
  Buffer.from(links.map((link) => `<< /S /URI /URI (${link}) >>`).join('\n'));
const resume = (url: string, username?: string) => ({
  basics: { profiles: [{ url, ...(username && { username }) }] },
});

describe('withLinksOfFile', () => {
  it('puts back a lost hyphen, and drops the query of the link', () => {
    expect(
      withLinksOfFile(
        resume('https://www.linkedin.com/in/janedoe', 'janedoe'),
        pdf('https://www.linkedin.com/in/jane-doe?jobid=1#top'),
      ),
    ).toEqual(resume('https://www.linkedin.com/in/jane-doe', 'jane-doe'));
  });

  it('repairs the site of the person', () => {
    expect(
      withLinksOfFile(
        { basics: { name: 'Jane', url: 'https://janedoe.com' } },
        pdf('https://jane-doe.com'),
      ),
    ).toEqual({ basics: { name: 'Jane', url: 'https://jane-doe.com' } });
  });

  it('keeps a username that is not a part of the address', () => {
    expect(
      withLinksOfFile(
        resume('https://example.com/janedoe', 'Jane'),
        pdf('https://example.com/jane-doe'),
      ),
    ).toEqual(resume('https://example.com/jane-doe', 'Jane'));
  });

  it.each([
    [
      'an address the file has',
      ['https://a.com/jane-doe', 'https://a.com/janedoe'],
    ],
    ['an address unlike any link', ['https://a.com/john']],
    ['everything when the file shows no links', []],
    ['everything when a link is broken', ['https://', 'mailto:a@a.com']],
  ])('keeps %s', (_, links) => {
    const read = resume('https://a.com/janedoe', 'janedoe');
    expect(withLinksOfFile(read, pdf(...links))).toEqual(read);
  });

  it('keeps a resume without the person or with a text for an address', () => {
    const file = pdf('https://a.com/jane-doe');
    expect(withLinksOfFile({ work: [] }, file)).toEqual({ work: [] });
    expect(withLinksOfFile(resume('janedoe'), file)).toEqual(resume('janedoe'));
  });

  it('never takes a hyphen out, or the letters of another address', () => {
    for (const [read, link] of [
      ['https://a.com/jane-doe', 'https://a.com/janedoe'],
      ['https://a.com/AbC', 'https://a.com/a-Bc'],
    ]) {
      expect(withLinksOfFile(resume(read), pdf(link))).toEqual(resume(read));
    }
  });

  it('does not choose between two links that fit', () => {
    const read = resume('https://a.com/janedoe', 'janedoe');
    const file = pdf('https://a.com/jane-doe', 'https://a.com/ja-nedoe');
    expect(withLinksOfFile(read, file)).toEqual(read);
  });

  it('keeps the query that was read', () => {
    expect(
      withLinksOfFile(
        resume('https://mysite.com/profile?id=7#cv'),
        pdf('https://my-site.com/profile?id=7&utm=1'),
      ),
    ).toEqual(resume('https://my-site.com/profile?id=7#cv'));
  });

  it('repairs the username beside a right address', () => {
    expect(
      withLinksOfFile(
        resume('https://a.com/in/jane-doe', 'janedoe'),
        pdf('https://a.com/in/jane-doe'),
      ),
    ).toEqual(resume('https://a.com/in/jane-doe', 'jane-doe'));
  });

  it('writes a username in letters, not in codes', () => {
    const link = 'https://a.com/in/jos%C3%A9-silva';
    expect(
      withLinksOfFile(
        resume('https://a.com/in/josésilva', 'josésilva'),
        pdf(link),
      ),
    ).toEqual(resume(link, 'josé-silva'));
    const broken = resume('https://a.com/in/%E9-a', 'a');
    expect(withLinksOfFile(broken, pdf('https://a.com/in/%E9-a'))).toEqual(
      broken,
    );
  });

  it('looks at no more than the first links of a file', () => {
    const many = Array.from({ length: LINKS_MAX }, (_, n) => `http://a.b/${n}`);
    const read = resume('https://a.com/janedoe');
    const file = pdf(...many, 'https://a.com/jane-doe');
    expect(withLinksOfFile(read, file)).toEqual(read);
  });
});
