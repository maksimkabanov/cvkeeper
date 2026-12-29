import { anonymize } from './anonymize';

const OPTIONS = {
  alias: '',
  clientNames: [
    { name: 'First Bank', shownAs: 'a large bank' },
    { name: 'Target', shownAs: 'a large retailer' },
  ],
  companyName: 'Acme',
};

/** Every field of the document, so that a new way to a name is seen here. */
const RESUME = {
  $schema: 'https://example.com/jane-doe.json',
  meta: { canonical: 'https://janedoe.example' },
  basics: {
    name: 'Jane Doe',
    label: 'Engineer',
    image: 'data:image/png;base64,AAAA',
    email: 'jane@doe.example',
    phone: '+34 600 000 000',
    url: 'https://janedoe.example',
    summary: 'Jane Doe built the core of First Bank.',
    location: {
      address: 'Main st. 1',
      postalCode: '08001',
      city: 'Barcelona',
      region: 'Catalonia',
      countryCode: 'ES',
    },
    profiles: [{ network: 'GitHub', username: 'janedoe' }],
  },
  work: [
    {
      id: 'w1',
      name: 'Acme',
      url: 'https://acme.example',
      position: 'Lead at First Bank',
      location: 'Madrid',
      description: 'Outsourcing',
      startDate: '2020-01',
      summary: 'Led by Doe',
      highlights: ['Saved FIRST BANK, or First\nBank, money'],
      keywords: ['Target'],
    },
    { name: 'Undecided Ltd', highlights: ['Undecided Ltd grew'] },
  ],
  projects: [
    {
      workId: 'w1',
      name: 'App of First Bank',
      entity: 'first bank',
      url: 'https://firstbank.example',
      description: 'For Target, to hit a target',
      roles: ['Lead'],
      keywords: ['Go'],
    },
  ],
  volunteer: [{ organization: 'Code Club', url: 'https://x.example' }],
  awards: [
    { title: 'Best of First Bank', awarder: 'First Bank' },
    { title: 'Second', awarder: 'City Hall' },
  ],
  education: [{ institution: 'MIT', url: 'https://mit.example' }],
  certificates: [
    { name: 'CKA', issuer: 'First Bank', url: 'https://cert.example/jane' },
    { name: 'Undecided Ltd Expert' },
  ],
  publications: [{ name: 'On Go', url: 'https://pub.example' }],
  references: [{ name: 'John', reference: 'Jane is great' }],
  skills: [{ name: 'Go', keywords: ['Target', 'github.com/janedoe'] }],
  languages: [{ language: 'English', fluency: 'C1' }],
  interests: [{ name: 'Chess' }],
};

describe('anonymize', () => {
  it('leaves nothing that names the person or a client', () => {
    const { data, names } = anonymize(RESUME, OPTIONS);
    expect(JSON.parse(JSON.stringify(data))).toEqual({
      basics: {
        name: 'J. D.',
        label: 'Engineer',
        summary: 'J. D. built the core of a large bank.',
        location: {
          city: 'Barcelona',
          region: 'Catalonia',
          countryCode: 'ES',
        },
      },
      work: [
        {
          id: 'w1',
          name: 'Acme',
          position: 'Lead at a large bank',
          location: 'Madrid',
          description: 'Outsourcing',
          startDate: '2020-01',
          summary: 'Led by J. D.',
          // Written in another way: the user has to see it in the preview
          highlights: ['Saved FIRST BANK, or a large bank, money'],
          keywords: ['Target'],
        },
        { highlights: ['a client grew'] },
      ],
      projects: [
        {
          workId: 'w1',
          name: 'App of a large bank',
          entity: 'a large bank',
          description: 'For a large retailer, to hit a target',
          roles: ['Lead'],
          keywords: ['Go'],
        },
      ],
      volunteer: [{ organization: 'Code Club' }],
      awards: [
        { title: 'Best of a large bank', awarder: 'a large bank' },
        { title: 'Second' },
      ],
      education: [{ institution: 'MIT' }],
      certificates: [
        { name: 'CKA', issuer: 'a large bank' },
        { name: 'Undecided Ltd Expert' },
      ],
      skills: [{ name: 'Go', keywords: ['Target', ''] }],
      languages: RESUME.languages,
      interests: RESUME.interests,
    });
    expect(names).toEqual([
      { name: 'Acme', shownAs: 'Acme' },
      { name: 'Undecided Ltd', shownAs: '' },
      { name: 'first bank', shownAs: 'a large bank' },
      { name: 'City Hall', shownAs: '' },
      { name: 'Target', shownAs: 'a large retailer' },
    ]);
  });

  const summaryOf = (name: string, summary: string, options = {}) =>
    (
      anonymize(
        { basics: { name, summary } },
        { ...OPTIONS, clientNames: [], ...options },
      ).data.basics as { summary: string }
    ).summary;

  it.each([
    ['Анна Иванова', 'Иванова Анна, а также АННА', 'А. И., а также А. И.'],
    ['Иванов Иван Петрович', 'Иван Иванов ведёт', 'И. И. П. ведёт'],
    ['JANE DOE', 'Jane Doe is here. Jane led', 'J. D. is here. J. D. led'],
    ['jane doe', 'Jane Doe led', 'J. D. led'],
    ['Jane Doe, PMP', 'Doe led. PMP certified', 'J. D. led. PMP certified'],
    ['Doe, Jane, PhD', 'Jane led, PhD', 'D. J. led, PhD'],
    ['DOE, JANE', 'Jane led', 'D. J. led'],
    ['Jane M. Doe', 'Jane Doe and Jane M. Doe', 'J. M. D. and J. M. D.'],
    ['Anna-Maria Smith-Jones', 'Anna Smith leads', 'A. S. leads'],
    ['Li Wu', 'Li led', 'L. W. led'],
    ['José Núñez', 'Jose\u0301 leads', 'J. N. leads'],
    ['Ann Lee', 'Annual report of Leeds', 'Annual report of Leeds'],
    ['Ann van der Berg', 'van, der, Ann van der Berg', 'van, der, A. V. D. B.'],
    ['(.*) Doe', 'All text of Doe', 'All text of D.'],
    ['', 'All text', 'All text'],
  ])('finds "%s" in a text by whole words', (name, text, shown) => {
    expect(summaryOf(name, text)).toBe(shown);
  });

  it('keeps the name of the company that holds the name of the person', () => {
    const summary = summaryOf('Jane Doe', 'Doe works at Doe Consulting', {
      companyName: 'Doe Consulting',
    });
    expect(summary).toBe('J. D. works at Doe Consulting');
  });

  it('takes out the contacts of the document however they are written', () => {
    const { data } = anonymize(
      {
        basics: {
          phone: '+34 600 00 00 11',
          url: 'https://janedoe.dev/',
          profiles: [{ username: '@jane_d' }],
          summary: '600000011, (34) 600-000-011, JaneDoe.dev, @jane_d: ok',
        },
      },
      OPTIONS,
    );
    expect(data.basics).toMatchObject({ summary: ', , , : ok' });
  });

  it.each([
    ['Write to jane@doe.example or +34 600-000-000', 'Write to or'],
    ['See (https://jane.example/cv) for more', 'See for more'],
    ['Code: github.com/janedoe, more', 'Code: , more'],
    ['Call (912) 555-4321 or 8 916 123-45-67', 'Call or'],
    ['Call 89161234567 or 8 (916) 123-45-67', 'Call or'],
    ['Call 06 12 34 56 78 or 06.12.34.56.78', 'Call or'],
    ['Call 612 34 56 78, tel. 612 345 678', 'Call , tel.'],
    ['Call (11) 91234-5678 or (11) 3456-7890', 'Call or'],
    ['Call 020 7946 0958 or 0171/123456', 'Call or'],
    ['Телефон: 9161234567', 'Телефон:'],
    ['Raised +10 000 000 EUR', 'Raised +10 000 000 EUR'],
    ['Served 612 345 678 requests', 'Served 612 345 678 requests'],
    ['01.02.2020-03.04.2021', '01.02.2020-03.04.2021'],
    ['02/2019 05/2020, 02/2019-05/20', '02/2019 05/2020, 02/2019-05/20'],
    ['01.02.19-03.04.21', '01.02.19-03.04.21'],
    ['Phone 01.02.2020-03.04.2021', 'Phone 01.02.2020-03.04.2021'],
    ['Go (15) 2014-2020, 0.123456789', 'Go (15) 2014-2020, 0.123456789'],
    ['Node.js/React, C++11 2014-2020', 'Node.js/React, C++11 2014-2020'],
  ])('takes contacts out of "%s"', (text, shown) => {
    expect(summaryOf('Jane Doe', text)).toBe(shown);
  });

  it('shows a code instead of the initials', () => {
    const { data } = anonymize(RESUME, { ...OPTIONS, alias: ' DEV-14 ' });
    expect(data.basics).toMatchObject({
      name: 'DEV-14',
      summary: 'DEV-14 built the core of a large bank.',
    });
  });

  it('speaks of an undecided client in the language of the resume', () => {
    const { data } = anonymize(
      { work: [{ name: 'Ромашка', summary: 'Ромашка растёт' }] },
      { ...OPTIONS, language: 'ru' },
    );
    expect(data.work).toEqual([{ summary: 'клиент растёт' }]);
  });

  it.each([null, [], { basics: 'x', work: [null, 1], projects: {} }])(
    'reads %j without an error',
    (content) => {
      expect(anonymize(content, OPTIONS).names).toEqual([]);
    },
  );

  it('stays fast on long texts', () => {
    const summary =
      'a'.repeat(100_000) + ' +1 '.repeat(50_000) + ' Jane'.repeat(20_000);
    // Of the processor, not of the clock: other work of the machine does not count
    const before = process.cpuUsage();
    summaryOf('Jane Doe', summary);
    expect(process.cpuUsage(before).user / 1000).toBeLessThan(2_000);
  });
});
