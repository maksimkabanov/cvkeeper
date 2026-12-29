import { namedSkills } from './named-skills';

const profile = (skills: unknown, keywords: unknown = []) => ({
  skills,
  keywords,
});

describe('namedSkills', () => {
  it('takes keywords as skills of a group and an entry without them as a skill', () => {
    expect(
      namedSkills([
        profile([
          { name: 'Frontend', keywords: ['React', 'CSS'] },
          { name: 'Docker', level: 'Expert' },
        ]),
      ]),
    ).toEqual([
      { key: 'react', name: 'React', groups: ['Frontend'] },
      { key: 'css', name: 'CSS', groups: ['Frontend'] },
      { key: 'docker', name: 'Docker', groups: [] },
    ]);
  });

  it('names a technology once, in all its groups, whatever its spelling', () => {
    expect(
      namedSkills([
        profile([{ name: 'Web', keywords: ['React'] }], ['ReactJS']),
        profile([{ name: 'Mobile', keywords: ['react.js'] }], ['Kafka']),
      ]),
    ).toEqual([
      { key: 'react', name: 'React', groups: ['Web', 'Mobile'] },
      { key: 'kafka', name: 'Kafka', groups: [] },
    ]);
  });

  it.each([
    ['nothing', null, null],
    ['blank names', [{ name: ' ', keywords: ['', ' - '] }], ['.']],
    ['other types', [null, 'React', { name: 1, keywords: 'React' }], 'React'],
  ])('finds none in %s', (_, skills, keywords) => {
    expect(namedSkills([profile(skills, keywords)])).toEqual([]);
  });
});
