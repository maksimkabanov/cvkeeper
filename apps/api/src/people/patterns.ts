/**
 * Spellings of one technology, in lower case and without spaces, dots, `-` and
 * `_`, which the search ignores anyway. A version after a name is ignored too
 * ("Java 17"), so it needs no spelling of its own.
 */
const SPELLINGS: readonly (readonly string[])[] = [
  ['javascript', 'js', 'ecmascript', 'es'],
  ['typescript', 'ts'],
  ['nodejs', 'node'],
  ['react', 'reactjs'],
  ['vue', 'vuejs'],
  ['nextjs', 'next'],
  ['nuxt', 'nuxtjs'],
  ['nestjs', 'nest'],
  ['express', 'expressjs'],
  ['go', 'golang'],
  ['python', 'py'],
  ['ruby on rails', 'rails', 'ror'],
  ['c#', 'csharp'],
  ['c++', 'cpp'],
  ['net', 'dotnet', 'netcore'],
  ['aspnet', 'aspnetcore'],
  [
    '1c',
    '1с',
    '1centerprise',
    '1спредприятие',
    '1c:enterprise',
    '1с:предприятие',
  ],
  ['postgresql', 'postgres', 'pgsql'],
  ['sql server', 'mssql', 'microsoft sql server', 'ms sql server', 'ms sql'],
  ['mongodb', 'mongo'],
  ['elasticsearch', 'elastic', 'elastic search'],
  ['kafka', 'apache kafka'],
  ['spark', 'apache spark', 'pyspark'],
  ['airflow', 'apache airflow'],
  ['rabbitmq', 'rabbit'],
  ['kubernetes', 'k8s'],
  ['aws', 'amazon web services'],
  ['gcp', 'google cloud', 'google cloud platform'],
  ['azure', 'microsoft azure'],
  ['ci/cd', 'cicd'],
  ['machine learning', 'ml'],
  ['tailwind', 'tailwindcss'],
  ['spring', 'spring framework'],
].map((names) => names.map(plainSkill));

/** What stands inside a name without making another one of it. */
const GAP = String.raw`[\s._-]*`;
/** What stands between the names in "AWS (S3, Lambda)". */
const BETWEEN = String.raw`[,;/()|]`;
const VERSION = String.raw`(v?[0-9][0-9\s.+_-]*)?`;

function plainSkill(name: string): string {
  return name.toLowerCase().replace(/[\s._-]+/g, '');
}

/** Every spelling of a technology, in lower case and without what is ignored. */
export function spellingsOf(name: string): readonly [string, ...string[]] {
  const plain = plainSkill(name);
  const [first, ...others] =
    SPELLINGS.find((names) => names.includes(plain)) ?? [];
  return first === undefined ? [plain] : [first, ...others];
}

/** The same for every spelling of one technology; empty for a name of signs only. */
export const skillKey = (name: string): string => spellingsOf(name)[0];

const escaped = (text: string) =>
  text.replace(/[\\^$.*+?()[\]{}|]/g, String.raw`\$&`);

/**
 * A regular expression that finds a technology in a keyword: the whole keyword
 * or a part of a list, in any of its spellings, but not a part of another name
 * ("Java" is not in "JavaScript"). It is written in what JavaScript and
 * Postgres read the same; case is ignored by a flag.
 */
export function skillPattern(skill: string): string {
  const names = spellingsOf(skill).map((name) => {
    const letters = Array.from(name, escaped).join(GAP);
    // "C4" and "R2" are names of their own
    return Array.from(name).length > 1 ? `${letters}${GAP}${VERSION}` : letters;
  });
  return `(^|${BETWEEN})${GAP}(${names.join('|')})${GAP}($|${BETWEEN})`;
}

/** The words of a text a user searches for. */
export const wordsOf = (text: string): string[] =>
  text.split(/\s+/).filter(Boolean);

const startsWithLetter = (word: string) => /^[\p{L}\p{N}]/u.test(word);

/** Finds a text with a word that starts so. For Postgres only. */
export const wordPattern = (word: string): string =>
  `${startsWithLetter(word) ? String.raw`\m` : ''}${escaped(word)}`;

/**
 * The same in a whole document written as text, where a line break is `\n` and
 * names of fields must not be found.
 */
export function documentPattern(word: string): string {
  const written = escaped(JSON.stringify(word).slice(1, -1));
  const start = startsWithLetter(word) ? String.raw`(\m|\\[nrt])` : '';
  return `${start}${written}(?![^"]*": )`;
}
