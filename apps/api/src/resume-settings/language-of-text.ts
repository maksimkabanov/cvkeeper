import type { ResumeLanguage } from './resume-settings.dto';

/**
 * Short words that nearly every text of the language has and the others do
 * not. Those that a similar language shares ("para", "con", "en") are left
 * out: its text must not pass for this one.
 */
const COMMON_WORDS: Record<ResumeLanguage, readonly string[]> = {
  en: ['the', 'and', 'of', 'with', 'for'],
  es: ['el', 'los', 'las', 'y', 'del', 'una'],
  ru: ['и', 'в', 'на', 'с', 'по', 'для', 'от'],
};

/** Letters of languages that share common words with Russian. */
const NOT_RUSSIAN = /[іїєґў]/i;

/** Fewer say nothing: a name of a university or of a book has some too. */
const ENOUGH = 3;

/** Says nothing about the language, and may be very long. */
const SKIPPED = new Set(['image', 'url', 'email', 'name']);

/**
 * The language most of a resume is written in, to start its look with.
 * Undefined when that is not clear: little text, or another language.
 */
export function languageOfText(content: unknown): ResumeLanguage | undefined {
  const text = textsOf(content).join('\n');
  const counts = new Map<string, number>();
  for (const word of text.toLowerCase().match(/\p{L}+/gu) ?? []) {
    counts.set(word, (counts.get(word) ?? 0) + 1);
  }
  const [first, second] = Object.entries(COMMON_WORDS)
    .map(([language, words]) => ({
      language: language as ResumeLanguage,
      found: words.reduce((sum, word) => sum + (counts.get(word) ?? 0), 0),
    }))
    .sort((a, b) => b.found - a.found);
  // A resume in one language quotes titles in another, but not half of it
  if (first.found < ENOUGH || first.found < second.found * 2) return undefined;
  if (first.language === 'ru' && NOT_RUSSIAN.test(text)) return undefined;
  return first.language;
}

function textsOf(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (typeof value !== 'object' || value === null) return [];
  return Object.entries(value).flatMap(([key, part]) =>
    SKIPPED.has(key) ? [] : textsOf(part),
  );
}
