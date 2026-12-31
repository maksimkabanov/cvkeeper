import { commonSkills, type Known, skillReader } from './comparison';

const NOW = new Date('2026-06-15T00:00:00Z');
const person = (
  profiles: { listed?: unknown; used?: string[] }[],
  rated: Known['rated'] = [],
): Known => ({
  rated,
  profiles: profiles.map(({ listed, used }) => ({
    skills: listed,
    entries: used
      ? [
          {
            section: 'work',
            name: null,
            position: null,
            startDate: '2026-01',
            endDate: null,
            keywords: used,
          },
        ]
      : null,
  })),
});
const rated = (name: string, level: number | null, proposed?: number) => ({
  key: name.toLowerCase().replace(' ', ''),
  name,
  level,
  proposedLevel: proposed ?? null,
});

describe('skillReader', () => {
  it('counts copies of one job in several profiles once', () => {
    const read = skillReader('Kubernetes', NOW);
    expect(read(person([{ used: ['k8s'] }, { used: ['K8s'] }]))).toMatchObject({
      named: true,
      months: 6,
      current: true,
      lastUsed: null,
    });
  });

  it.each([
    ['a group', [{ name: 'Backend', keywords: ['Java 17'] }], true],
    ['a skill without keywords', [{ name: 'Java' }], true],
    ['another name', [{ name: 'JavaScript' }], false],
    ['a broken document', [null, 'Java', { keywords: 'Java' }], false],
    ['no list at all', { name: 'Java' }, false],
  ])('looks into the section of skills: %s', (_, listed, named) => {
    expect(skillReader('Java', NOW)(person([{ listed }]))).toMatchObject({
      named,
      months: 0,
    });
  });

  it('takes the level of the skill itself before that of a version', () => {
    const levels = [rated('Java 17', 5), rated('Java', 2, 3)];
    expect(skillReader('Java', NOW)(person([], levels))).toMatchObject({
      level: 2,
      proposedLevel: 3,
      named: false,
    });
  });
});

describe('commonSkills', () => {
  it('counts people, not mentions, and knows spellings and levels', () => {
    const people = [
      person([{ used: ['Go'] }, { used: ['Golang', 'Rust'] }]),
      person([{ used: ['Go', 'Vue'] }]),
      person([{ listed: [{ name: 'x'.repeat(500) }] }], [rated('Vue', 1)]),
    ];
    expect(commonSkills(people)).toEqual(['Go', 'Vue', 'Rust']);
  });
});
