/** Levels of a language from the least, those of CEFR and a native speaker. */
export const LANGUAGE_LEVELS = [
  'A1',
  'A2',
  'B1',
  'B2',
  'C1',
  'C2',
  'NATIVE',
] as const;
export type LanguageLevel = (typeof LANGUAGE_LEVELS)[number];

/** Without case and accents. */
const plain = (text: string) =>
  text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();

/** Languages in which names of languages are known: more than the interface has, as people write them in any. */
const NAMED_IN = ['en', 'es', 'fr', 'pt', 'ru'];

const LETTERS = Array.from('abcdefghijklmnopqrstuvwxyz');

/** The names of each language in all of `NAMED_IN`. */
const NAMES: readonly (readonly string[])[] = LETTERS.flatMap((first) =>
  LETTERS.map((second) => first + second),
).flatMap((code) => {
  const names = NAMED_IN.map((locale) =>
    new Intl.DisplayNames([locale], {
      type: 'language',
      fallback: 'none',
    }).of(code),
  ).filter((name) => name !== undefined);
  return names.length > 0 ? [[...new Set(names.map(plain))]] : [];
});

/** Whether the words of `part` stand in `text` as whole words. */
const holds = (text: string, part: string) =>
  ` ${text.replace(/[^\p{L}\p{N}]+/gu, ' ')} `.includes(` ${part} `);

/**
 * Tells whether a language of a resume is the one asked for, whatever of the
 * languages of resumes both are named in: "Inglés" is "English".
 */
export function languageMatcher(asked: string): (language: string) => boolean {
  const name = plain(asked);
  const names = NAMES.find((known) => known.includes(name)) ?? [name];
  return (language) => {
    const text = plain(language);
    return names.some((known) => holds(text, known));
  };
}

/**
 * Words people and LinkedIn use instead of a level, in the languages of resumes
 * and as `plain` leaves them. The first that fits counts.
 */
const WORDS: readonly [LanguageLevel, RegExp][] = [
  [
    'NATIVE',
    /\b(native|bilingual|mother tongue|nativ[oa]|matern[ao]|maternelle|bilingue|natif)\b|родно|носител|билингв/,
  ],
  ['B1', /limited working|limitad|limitee|ограниченн/],
  ['B2', /upper|professional working|medio alto|выше среднего/],
  [
    'C1',
    /\b(advanced|fluent|full professional|proficient|avanzado|avancado|avance|fluido|fluente|courant|couramment)\b|свободн|продвинут/,
  ],
  ['A2', /elementa|elementary|pre-?intermediate|ниже среднего/],
  ['B1', /\bintermedia|\bintermedio|средн/],
  [
    'A1',
    /\b(beginner|basic|basico|principiante|debutant|iniciante|notions)\b|начальн|базов/,
  ],
];

/** The Cyrillic letters people type in "С1" and "В2". */
const LATIN: Record<string, string> = { а: 'a', в: 'b', с: 'c' };

/** The level a resume names; undefined when its words say none. */
export function levelOf(fluency: string): LanguageLevel | undefined {
  const text = plain(fluency);
  if (WORDS[0][1].test(text)) return 'NATIVE';
  const levels = text
    .replace(/[авс](?=[12])/g, (letter) => LATIN[letter])
    .match(/(?<![a-z])[abc][12](?![0-9])/g);
  // "B1-B2" promises the first
  if (levels) return levels.sort()[0].toUpperCase() as LanguageLevel;
  return WORDS.find(([, words]) => words.test(text))?.[0];
}

export const reaches = (
  level: LanguageLevel | undefined,
  least: LanguageLevel,
) =>
  level !== undefined &&
  LANGUAGE_LEVELS.indexOf(level) >= LANGUAGE_LEVELS.indexOf(least);
