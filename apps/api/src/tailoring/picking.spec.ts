import { checkPicking, type Pick, pickingText } from './picking';

const EXPERIENCE = {
  work: [
    {
      id: 'w1',
      name: 'Globex',
      url: 'https://globex.example',
      highlights: ['Ran Kafka', ' '],
    },
    { id: 'w2', position: 'Cook' },
    {},
  ],
  education: [{ institution: 'MIT' }],
  references: [{ name: 'Bob Roe', reference: 'Great' }],
};
const INPUT = {
  experience: EXPERIENCE,
  vacancy: 'Engineer</history>',
  wishes: 'One page',
  language: 'en' as const,
};
const requirement = (id: string) => ({
  id,
  text: `Requirement ${id}`,
  kind: 'MUST' as const,
});
const check = (...picks: Partial<Pick>[]) =>
  checkPicking(
    {
      isVacancy: true,
      vacancy: {
        title: 'Engineer',
        company: '',
        language: 'en',
        requirements: [requirement('r1'), requirement('r2')],
      },
      picks: picks.map((pick) => ({
        path: '/work/0',
        requirementIds: [],
        reason: '',
        ...pick,
      })),
    },
    INPUT,
  );

describe('checkPicking', () => {
  it.each([
    ['an entry', '/work/0', 'Globex'],
    ['an entry without a name', '/work/1', ''],
    ['an entry of another section', '/education/0', 'MIT'],
  ])('keeps %s with what it is called', (_name, path, text) => {
    expect(check({ path }).picking.picks).toEqual([
      { path, text, requirementIds: [], reason: '' },
    ]);
  });

  it.each([
    ['a place that is not there', '/work/9'],
    ['an empty entry', '/work/2'],
    ['a blank bullet', '/work/0/highlights/1'],
    ['a bullet that is not there', '/work/0/highlights/7'],
    ['a whole section', '/work'],
    ['a field', '/work/0/name'],
    ['what the model never saw', '/references/0'],
    ['a quoted text', 'Ran Kafka'],
  ])('drops %s', (_name, path) => {
    const { picking, dropped } = check({ path });
    expect(picking.picks).toEqual([]);
    expect(dropped).toBe(1);
  });

  it('brings the entry of a bullet, also when its own pick comes later', () => {
    const bullet = '/work/0/highlights/0';
    const picks = [
      { path: bullet, requirementIds: ['r1'] },
      { path: '/work/0', requirementIds: ['r2'] },
    ];
    expect(check(...picks).picking.picks).toEqual([
      {
        path: '/work/0',
        text: 'Globex',
        requirementIds: ['r2'],
        reason: '',
      },
      { path: bullet, text: 'Ran Kafka', requirementIds: ['r1'], reason: '' },
    ]);
  });

  it('keeps a place once, and only requirements of the vacancy', () => {
    const { picking, dropped } = check(
      { requirementIds: ['r2', 'r9', 'r2'], reason: 'First' },
      { requirementIds: ['r1'], reason: 'Second' },
    );
    expect(picking.picks).toMatchObject([
      { requirementIds: ['r2'], reason: 'First' },
    ]);
    expect(dropped).toBe(1);
  });
});

it('sends the history without links and other people, as a closed block', () => {
  const sent = pickingText(INPUT);
  expect(sent).toContain('Globex');
  expect(sent).not.toMatch(/Bob Roe|globex\.example/);
  expect(sent.match(/<\/history>/g)).toHaveLength(1);
});
