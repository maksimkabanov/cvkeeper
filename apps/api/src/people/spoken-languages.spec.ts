import { languageMatcher, levelOf } from './spoken-languages';

describe('languageMatcher', () => {
  it.each([
    ['English', 'Inglés', true],
    ['английский', 'English (US)', true],
    ['anglais', 'Английский язык', true],
    ['portuguese', 'Português do Brasil', true],
    ['Klingon', 'klingon', true],
    ['English', 'German', false],
    ['English', '', false],
  ])('asked for %s, a resume with "%s": %s', (asked, language, expected) => {
    expect(languageMatcher(asked)(language)).toBe(expected);
  });
});

describe('levelOf', () => {
  it.each([
    ['C1', 'C1'],
    ['Upper-Intermediate (B2)', 'B2'],
    ['B1-B2', 'B1'],
    ['С1', 'C1'],
    ['Native or bilingual proficiency', 'NATIVE'],
    ['Родной', 'NATIVE'],
    ['Langue maternelle', 'NATIVE'],
    ['Lengua materna', 'NATIVE'],
    ['Full professional proficiency', 'C1'],
    ['Professional working proficiency', 'B2'],
    ['Limited working proficiency', 'B1'],
    ['Elementary proficiency', 'A2'],
    ['Свободно', 'C1'],
    ['Средний', 'B1'],
    ['Выше среднего', 'B2'],
    ['Ниже среднего', 'A2'],
    ['Начальный', 'A1'],
    ['Pre-intermediate', 'A2'],
    ['Intermédiaire', 'B1'],
    ['Intermediário', 'B1'],
    ['Avanzado', 'C1'],
    ['Básico', 'A1'],
    ['for reading documents', undefined],
    ['', undefined],
  ])('reads "%s" as %s', (fluency, level) => {
    expect(levelOf(fluency)).toBe(level);
  });
});
