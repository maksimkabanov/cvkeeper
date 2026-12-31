/**
 * Finds names of technologies and numbers in texts, to tell whether a new text
 * says something its source does not.
 */

/** Spellings of the same thing. Only pairs nobody would call different. */
const SYNONYMS = [
  ['JavaScript', 'JS'],
  ['TypeScript', 'TS'],
  ['Node.js', 'Node'],
  ['React', 'React.js'],
  ['Vue', 'Vue.js'],
  ['Go', 'Golang'],
  ['C#', 'CSharp'],
  ['.NET', 'dotnet'],
  ['PostgreSQL', 'Postgres'],
  ['MongoDB', 'Mongo'],
  ['Kubernetes', 'K8s'],
  ['AWS', 'Amazon Web Services'],
  ['GCP', 'Google Cloud', 'Google Cloud Platform'],
  ['CI/CD', 'Continuous Integration'],
  ['ML', 'Machine Learning'],
  ['REST', 'RESTful', 'REST API', 'RESTful API'],
];

/** `Node.js`, `NodeJS` and `node js` are one key. */
const keyOf = (term: string) => term.toLowerCase().replace(/[\s./-]+/g, '');

/** The term as a whole word, with any or no separators between its parts. */
function patternOf(term: string): string {
  const parts = term
    .split(/[\s./-]+/)
    .filter(Boolean)
    .map((part) => part.replace(/[\\^$.*+?()[\]{}|/]/g, '\\$&'));
  // `C` is not in `C++`, nor `Java` in `JavaScript`; `API` is in `APIs`
  return `(?<![\\p{L}\\p{N}])${parts.join('[\\s./-]*')}s?(?![\\p{L}\\p{N}+#])`;
}

/** `APIs` is `API`; a pattern finds the plural by itself. */
const singular = (term: string) => term.replace(/(?<=\p{Lu}{2})s$/u, '');

/** Whether the text names the term, in any of its spellings. */
export function mentions(text: string, name: string): boolean {
  const term = singular(name);
  const key = keyOf(term);
  if (!key) return false;
  const spellings = SYNONYMS.find((group) =>
    group.some((spelling) => keyOf(spelling) === key),
  );
  return [term, ...(spellings ?? [])].some((spelling) =>
    new RegExp(patternOf(spelling), 'iu').test(text),
  );
}

/** The numbers of a text; `1,000` and `1 000` are `1000`. */
export function numbersOf(text: string): string[] {
  const joined = text.replace(/(?<=\d)[.,\s](?=\d{3}(?!\d))/g, '');
  return (joined.match(/\d+(?:[.,]\d+)*/g) ?? []).map((number) =>
    number.replaceAll(',', '.'),
  );
}

const WORD = /[\p{L}\p{N}][\p{L}\p{M}\p{N}+#]*(?:[./-][\p{L}\p{N}+#]+)*/gu;

/**
 * The words written like a name: `Kafka` inside a sentence, `gRPC`, `C++`. The
 * capital letter that only starts a sentence says nothing.
 */
export function namesIn(text: string): string[] {
  return [...text.matchAll(WORD)]
    .filter(({ 0: word, index }) => {
      if (word.length < 2) return false;
      if (/.\p{Lu}|[+#]|\p{L}\p{N}/u.test(word)) return true;
      const startsSentence = /(?:^|[.!?:\n•|·])[\s"'«“(*–—-]*$/u.test(
        text.slice(0, index),
      );
      return /^\p{Lu}/u.test(word) && !startsSentence;
    })
    .map(([word]) => word);
}
