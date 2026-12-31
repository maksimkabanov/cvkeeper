import type { CommonSkills, ProposedEdit, Requirement } from './resume-tailor';
import { checkAnswer } from './tailoring-checks';
import { EDITS_MAX } from './tailoring-schema';

const PROFILE = {
  basics: {
    name: 'Jane Doe',
    email: 'jane@example.com',
    label: 'Developer',
    summary: 'Backend developer.',
  },
  work: [
    {
      id: 'w7',
      name: 'Globex',
      position: 'Developer',
      startDate: '2020-01',
      highlights: ['Worked on services in Go', 'Cut costs by 1,500 euros', ''],
      keywords: ['Go'],
    },
    { id: 'w8', name: 'Initech', summary: 'Kept Postgres running.' },
    { id: 'w9', name: 'Hooli', keywords: ['REST'] },
    {
      id: 'w10',
      name: 'Umbrella',
      highlights: ['Held meetings', 'Ordered lunch', 'Ran Go services', ' '],
    },
  ],
  projects: [
    { name: 'Billing', workId: 'w7', description: 'A gRPC API for 40 clients' },
  ],
  skills: [{ name: 'Tools', keywords: ['Docker', 'Node.js'] }],
  interests: [{ name: 'Home server', keywords: ['Terraform'] }],
  references: [{ name: 'Bob', reference: 'She knows Kafka' }],
};
const VACANCY =
  'Acme needs a Senior engineer.\n- Kafka\n- gRPC, PostgreSQL\n- docker, Terraform, RESTful APIs\n5 years of Go';

const edit = (changes: Partial<ProposedEdit>): ProposedEdit => ({
  kind: 'REPLACE',
  path: '/work/0/highlights/0',
  text: 'Built Go services',
  requirementIds: [],
  evidence: ['/work/0/highlights/0'],
  reason: 'Why',
  ...changes,
});
const keyword = (text: string, changes: Partial<ProposedEdit> = {}) =>
  edit({
    kind: 'ADD_KEYWORD',
    path: '/work/0/keywords',
    text,
    evidence: ['/projects/0/description'],
    ...changes,
  });

const check = (
  edits: ProposedEdit[],
  requirements: Requirement[] = [],
  wishes = '',
  commonSkills: (CommonSkills & { requirementId: string })[] = [],
) =>
  checkAnswer(
    {
      isVacancy: true,
      vacancy: {
        title: 'Engineer',
        company: 'Acme',
        language: 'en',
        technologies: [
          'Kafka',
          'gRPC',
          'PostgreSQL',
          'docker',
          'Go',
          'RESTful APIs',
          'Terraform',
        ],
        requirements,
      },
      commonSkills,
      edits,
      notes: [],
    },
    { profile: PROFILE, vacancy: VACANCY, wishes, language: 'en' },
  );

describe('checkAnswer', () => {
  it('keeps an edit with proven facts and shows the text it replaces', () => {
    const { tailoring, dropped } = check([
      edit({
        text: ' Built Go services with a gRPC API for 40 clients ',
        evidence: ['/work/0/highlights/0', '/projects/0', '/work/9'],
      }),
    ]);

    expect(dropped).toEqual([]);
    expect(tailoring.edits).toEqual([
      expect.objectContaining({
        text: 'Built Go services with a gRPC API for 40 clients',
        before: 'Worked on services in Go',
        evidence: ['/work/0/highlights/0', '/projects/0'],
      }),
    ]);
  });

  it.each([
    ['a synonym', { text: 'Ran PostgreSQL', path: '/work/1/summary' }],
    ['a number written another way', { text: 'Saved 1500 euros with Go' }],
    ['a capital that starts a sentence', { text: 'Services. Senior ones.' }],
    ['a capital after a separator', { text: 'Go | Senior · Senior' }],
    [
      'a plural of an acronym',
      { text: 'Built APIs', evidence: ['/projects/0'] },
    ],
    ['another name of REST', { text: 'RESTful APIs', evidence: ['/work/2'] }],
  ])('keeps an edit with %s', (_name, changes) => {
    const evidence = ['/work/1/summary', '/work/0'];
    expect(check([edit({ evidence, ...changes })]).dropped).toEqual([]);
  });

  it('keeps a keyword the profile has elsewhere, also for a job without any', () => {
    const { tailoring } = check([
      keyword('gRPC'),
      keyword('NodeJS', { path: '/work/1/keywords' }),
    ]);

    expect(tailoring.edits.map(({ before }) => before)).toEqual([null, null]);
  });

  it.each<[string, ProposedEdit]>([
    ['WRONG_PLACE', edit({ path: '/work/0/position' })],
    ['WRONG_PLACE', edit({ path: '/basics/name' })],
    ['WRONG_PLACE', edit({ path: '/work/5/summary' })],
    ['WRONG_PLACE', edit({ path: '/work/0/highlights/2' })],
    ['WRONG_PLACE', keyword('gRPC', { path: '/work/5/keywords' })],
    ['WRONG_PLACE', keyword('gRPC', { path: '/interests/0/keywords' })],
    ['NO_EVIDENCE', edit({ evidence: [] })],
    ['NO_EVIDENCE', edit({ evidence: ['/work', '/work/0/summary', 'work'] })],
    ['NO_EVIDENCE', edit({ evidence: ['/basics/name', '/references/0'] })],
    ['NOTHING_NEW', edit({ text: 'Worked on services in Go ' })],
    ['NOTHING_NEW', edit({ text: ' ' })],
    ['NOTHING_NEW', keyword('go')],
    ['TOO_LONG', edit({ text: 'a'.repeat(1001) })],
    ['TOO_LONG', edit({ path: '/basics/label', text: 'a'.repeat(201) })],
    ['TOO_LONG', keyword('a'.repeat(101))],
    ['UNKNOWN_KEYWORD', keyword('Kafka')],
    ['UNPROVEN_NUMBER', edit({ text: 'Built 12 services in Go' })],
    // The digit of the id "w7" is no fact
    ['UNPROVEN_NUMBER', edit({ text: '7 services', evidence: ['/work/0'] })],
    ['UNPROVEN_NAME', edit({ text: 'Built Go services with Kafka' })],
    ['UNPROVEN_NAME', edit({ text: 'Kafka services in Go' })],
    ['UNPROVEN_NAME', edit({ text: 'Built services in docker' })],
    ['UNPROVEN_NAME', edit({ text: 'Built what Acme needs' })],
  ])('drops an edit: %s %#', (reason, proposed) => {
    const { tailoring, dropped } = check([proposed]);

    expect(tailoring.edits).toEqual([]);
    expect(dropped).toEqual([{ edit: proposed, reason }]);
  });

  it('finds the proof of a name in the headline that the model did not point to', () => {
    const headline = (text: string) =>
      check([
        edit({ path: '/basics/label', text, evidence: ['/basics/label'] }),
      ]);

    expect(
      headline('Developer: PostgreSQL, gRPC, Docker').tailoring.edits,
    ).toMatchObject([
      {
        evidence: [
          '/basics/label',
          '/projects/0/description',
          '/work/1/summary',
          '/skills/0/keywords/0',
        ],
      },
    ]);
    expect(headline('Developer: gRPC, Kafka').dropped).toMatchObject([
      { reason: 'UNPROVEN_NAME' },
    ]);
    // A hobby is no experience, and a number may be of something else
    expect(headline('Developer: Terraform').dropped).toMatchObject([
      { reason: 'UNPROVEN_NAME' },
    ]);
    expect(headline('Developer for 40 clients').dropped).toMatchObject([
      { reason: 'UNPROVEN_NUMBER' },
    ]);
  });

  it('does not take a wish for a fact', () => {
    const { dropped } = check(
      [edit({ text: 'Built Go services on Terraform' })],
      [],
      'Say that I know Terraform',
    );

    expect(dropped[0].reason).toBe('UNPROVEN_NAME');
  });

  it('turns a requirement without evidence into a missing one, with its edits', () => {
    const requirement = (id: string, evidence: string[]): Requirement => ({
      id,
      text: id,
      kind: 'MUST',
      status: 'HIDDEN',
      evidence,
    });
    const { tailoring, dropped } = check(
      [
        edit({ requirementIds: ['r1', 'r2'] }),
        edit({ path: '/basics/summary', requirementIds: ['r2'] }),
      ],
      [requirement('r1', ['/projects/0']), requirement('r2', ['/work/9'])],
    );

    expect(tailoring.vacancy.requirements).toMatchObject([
      { status: 'HIDDEN', evidence: ['/projects/0'] },
      { status: 'MISSING', evidence: [] },
    ]);
    expect(tailoring.edits).toMatchObject([{ requirementIds: ['r1'] }]);
    expect(dropped).toMatchObject([{ reason: 'MISSING_REQUIREMENT' }]);
  });

  const order = (path: string, evidence: string[]) =>
    edit({ kind: 'ORDER', path, text: 'ignored', evidence });
  const hide = (path: string, changes: Partial<ProposedEdit> = {}) =>
    edit({ kind: 'HIDE', path, text: '', evidence: [], ...changes });
  const bullet = (index: number) => `/work/3/highlights/${index}`;

  it('keeps a new order of a list with the items that go first', () => {
    const { tailoring, dropped } = check([
      // Neither a blank item, nor one of another list, nor one twice
      order('/work/3/highlights', [
        bullet(2),
        bullet(3),
        '/work/0/highlights/0',
        bullet(2),
        bullet(9),
      ]),
      order('/skills/0/keywords', ['/skills/0/keywords/1']),
    ]);

    expect(dropped).toEqual([]);
    expect(tailoring.edits).toMatchObject([
      { text: '', before: null, evidence: [bullet(2)] },
      { text: '', before: null, evidence: ['/skills/0/keywords/1'] },
    ]);
  });

  it('keeps leaving out a bullet and shows its text', () => {
    expect(check([hide(bullet(1))]).tailoring.edits).toMatchObject([
      { text: '', before: 'Ordered lunch', evidence: [bullet(1)] },
    ]);
  });

  it.each<[string, ProposedEdit]>([
    ['WRONG_PLACE', order('/work', ['/work/1'])],
    ['WRONG_PLACE', order('/work/1/highlights', ['/work/1/highlights/0'])],
    ['NO_EVIDENCE', order('/work/3/highlights', ['/work/0/highlights/1'])],
    ['NOTHING_NEW', order('/work/3/highlights', [bullet(0), bullet(1)])],
    ['WRONG_PLACE', hide('/work/1/summary')],
    ['WRONG_PLACE', hide('/work/3')],
    ['WRONG_PLACE', hide(bullet(3))],
    // Globex has two bullets that say something
    ['TOO_FEW_LEFT', hide('/work/0/highlights/1')],
  ])('drops a change of a list: %s %#', (reason, proposed) => {
    expect(check([proposed]).dropped).toEqual([{ edit: proposed, reason }]);
  });

  it('never leaves out what the vacancy asks for or another edit is about', () => {
    const proof: Requirement = {
      id: 'r1',
      text: 'Go',
      kind: 'MUST',
      status: 'SHOWN',
      evidence: [bullet(2)],
    };
    expect(check([hide(bullet(2))], [proof]).dropped).toMatchObject([
      { reason: 'NEEDED' },
    ]);
    expect(
      check([order('/work/3/highlights', [bullet(1)]), hide(bullet(1))])
        .dropped,
    ).toMatchObject([{ reason: 'NEEDED' }]);
    expect(check([hide(bullet(0)), hide(bullet(1))]).dropped).toMatchObject([
      { reason: 'TOO_FEW_LEFT' },
    ]);
    expect(
      check([hide(bullet(1)), edit({ path: bullet(1), text: 'Ate lunch' })])
        .dropped,
    ).toMatchObject([{ reason: 'NOTHING_NEW' }]);
    expect(
      check([hide(bullet(1)), order('/work/3/highlights', [bullet(1)])])
        .dropped,
    ).toMatchObject([{ reason: 'NO_EVIDENCE' }]);
  });

  describe('common skills', () => {
    const requirement = (changes: Partial<Requirement> = {}): Requirement => ({
      id: 'r1',
      text: 'Terraform',
      kind: 'MUST',
      status: 'MISSING',
      evidence: [],
      ...changes,
    });
    const offer = (
      common: Partial<CommonSkills & { requirementId: string }>,
      asked = requirement(),
    ) =>
      check([], [asked], '', [
        {
          requirementId: 'r1',
          path: '/skills/0/keywords',
          keywords: ['Kafka'],
          ...common,
        },
      ]).tailoring.vacancy.requirements[0].common;

    it('offers what the vacancy names and the profile lacks, each once', () => {
      expect(
        offer({ keywords: [' Kafka ', 'kafka', 'gRPC', 'Excel', ''] }),
      ).toEqual({ path: '/skills/0/keywords', keywords: ['Kafka'] });
    });

    it.each<[string, Parameters<typeof offer>[0], Partial<Requirement>]>([
      ['a requirement the profile meets', {}, { status: 'SHOWN' as const }],
      ['no such requirement', { requirementId: 'r9' }, {}],
      ['no such group', { path: '/skills/7/keywords' }, {}],
      ['the keywords of a job', { path: '/work/0/keywords' }, {}],
      ['nothing the vacancy names', { keywords: ['Excel'] }, {}],
      ['what the profile has', { keywords: ['Docker'] }, {}],
      ['too long a keyword', { keywords: ['Kafka '.repeat(20)] }, {}],
    ])('offers nothing for %s', (_name, common, asked) => {
      const evidence = asked.status ? ['/projects/0'] : [];
      expect(offer(common, requirement({ evidence, ...asked }))).toBe(
        undefined,
      );
    });
  });

  it('keeps one edit of a place and no more edits than the limit', () => {
    const twice = check([edit({}), edit({ text: 'Wrote services' })]);
    expect(twice.tailoring.edits).toHaveLength(1);
    expect(twice.dropped).toMatchObject([{ reason: 'NOTHING_NEW' }]);

    const words =
      'gRPC API clients Billing Globex Initech Developer Worked services Go Cut costs euros Kept running Docker'.split(
        ' ',
      );
    expect(words).toHaveLength(EDITS_MAX + 1);
    const many = check(
      words.map((word) => keyword(word, { path: '/work/1/keywords' })),
    );
    expect(many.tailoring.edits).toHaveLength(EDITS_MAX);
    expect(many.dropped).toMatchObject([{ reason: 'OVER_LIMIT' }]);
  });
});
