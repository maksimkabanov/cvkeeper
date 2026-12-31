import type { ProposedEdit, Requirement } from './resume-tailor';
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
