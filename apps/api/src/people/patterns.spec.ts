import { skillPattern } from './patterns';

describe('skillPattern', () => {
  const finds = (skill: string, keyword: string) =>
    new RegExp(skillPattern(skill), 'i').test(keyword);

  it.each([
    ['Go', 'Golang'],
    ['golang', 'GO 1.22'],
    ['Postgres', 'PostgreSQL'],
    ['PostgreSQL', 'postgres 16'],
    ['nodejs', 'Node.js'],
    ['Node', 'NodeJS v20.1'],
    ['Java', 'Java 17+'],
    ['Vue', 'Vue3'],
    ['kubernetes', 'K8s'],
    ['spring boot', 'Spring-Boot 3'],
    ['S3', 'AWS (S3, Lambda)'],
    ['AWS', 'AWS (S3, Lambda)'],
    ['CI/CD', 'CI / CD'],
    ['.NET', 'C#/.NET 8'],
    ['C++', 'c++17'],
    ['C', 'C'],
    ['1С', '1С 8.3'],
    ['ISO 9001', 'ISO 9001'],
    ['Elixir', 'elixir'],
  ])('finds %s in "%s"', (skill, keyword) => {
    expect(finds(skill, keyword)).toBe(true);
  });

  it.each([
    ['Java', 'JavaScript'],
    ['Go', 'MongoDB'],
    ['Go', 'Google Cloud'],
    ['C', 'C++'],
    ['C', 'C#'],
    ['C', 'C4'],
    ['React', 'React Native'],
    ['Java 17', 'Java 8'],
    ['ISO 9001', 'ISO 27001'],
    ['a.b', 'axb'],
  ])('does not find %s in "%s"', (skill, keyword) => {
    expect(finds(skill, keyword)).toBe(false);
  });
});
