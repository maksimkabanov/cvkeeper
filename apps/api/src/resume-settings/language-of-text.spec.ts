import { languageOfText } from './language-of-text';

const resume = (summary: string, ...highlights: string[]) => ({
  basics: { name: 'Alex Morgan', summary },
  work: [{ name: 'Northwind', position: 'Frontend Engineer', highlights }],
});

describe('languageOfText', () => {
  it.each([
    [
      'en',
      'Engineer with ten years of building web applications for banks.',
      'Led the move to React and mentored five engineers',
    ],
    [
      'es',
      'Ingeniero con diez años de experiencia en el desarrollo web y móvil.',
      'Dirigí la migración del portal y una parte de los servicios',
    ],
    [
      'ru',
      'Разработчик с опытом в React, TypeScript и Node.js для банков.',
      'Перевёл портал на Micro-frontends и сократил время сборки',
    ],
    // Names of tools and one quoted title do not outweigh the text
    [
      'ru',
      'Опыт в разработке на Java и Kotlin, работа с Kafka и Spring.',
      'Перевёл книгу The Art of War для издательства, выступал на PyCon',
    ],
  ])('tells %s', (language, summary, highlight) => {
    expect(languageOfText(resume(summary, highlight))).toBe(language);
  });

  it.each([
    ['an empty resume', { basics: { name: 'Иван Петров' } }],
    ['no resume', null],
    ['lists of tools only', { skills: [{ keywords: ['React', 'Go', 'C'] }] }],
    [
      'Ukrainian',
      resume(
        'Розробник з досвідом на Java і Kotlin для банків',
        'Працював на проєктах по всій країні, відповідав на запити',
      ),
    ],
    [
      'Portuguese',
      resume(
        'Engenheiro com dez anos de experiência em desenvolvimento web e móvel',
        'Liderou a migração do portal para React com uma equipe de cinco',
      ),
    ],
    [
      'two languages in equal parts',
      resume(
        'Engineer with ten years of work for banks and shops',
        'Разработчик с опытом в банках и магазинах, работа на Java',
      ),
    ],
  ])('says nothing about %s', (_case, content) => {
    expect(languageOfText(content)).toBeUndefined();
  });
});
