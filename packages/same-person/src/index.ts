export { ADDRESS_NAME_MAX_LENGTH, addressName } from "./address-name";

/** Who a resume says it is of; either may be missing. */
export type Named = { name?: string; email?: string };

const CYRILLIC: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", ґ: "g", д: "d", е: "e", ё: "e", є: "e", ж: "zh", з: "z", и: "i", і: "i", й: "i",
  ї: "i", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "h", ц: "c",
  ч: "ch", ш: "sh", щ: "sh", ъ: "", ы: "i", ь: "", э: "e", ю: "iu", я: "ia",
};

/** What the ways to write a name in Latin letters differ in; the order matters. */
const SPELLINGS: [RegExp, string][] = [
  [/s(h?)ch/g, "sh"],
  [/kh/g, "h"],
  [/ph/g, "f"],
  [/ck/g, "k"],
  [/x/g, "ks"],
  [/t[sz]/g, "c"],
  [/[yj]/g, "i"],
  [/w/g, "v"],
  [/ł/g, "l"],
  [/ø/g, "o"],
  [/ß/g, "ss"],
  [/(\p{L})\1+/gu, "$1"],
  [/^ie/, "e"],
  [/aleksander/, "aleksandr"],
];

function wordOf(word: string): string {
  const latin = word
    // "Соловьев" is "Solovyev", "Татьяна" is "Tatyana"
    .replace(/[ьъ](?=[еёюяи])/g, "и")
    .replace(/[а-яёєіїґ]/g, (letter) => CYRILLIC[letter] ?? letter);
  return SPELLINGS.reduce((text, [from, to]) => text.replace(from, to), latin);
}

/** The words of a name in one spelling, whatever the alphabet; initials are left out. */
const wordsOf = (name: string): string[] =>
  name
    .toLowerCase()
    .replace(/['’`ʼ]/g, "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .split(/[^\p{L}\p{N}]+/u)
    .filter((word) => word.length > 1)
    .map(wordOf);

/** The rows of a file are compared with each other in the browser: each name is taken apart once. */
const known = new Map<string, string[]>();

function knownWordsOf(name: string): string[] {
  const words = known.get(name) ?? wordsOf(name);
  known.set(name, words);
  return words;
}

/** Equal, or one has words the other leaves out, such as a middle name. One word alone is not enough for that. */
function sameWords(a: string[], b: string[]): boolean {
  const [short, long] = a.length <= b.length ? [a, b] : [b, a];
  if (short.length === 0 || (short.length === 1 && long.length > 1)) return false;
  const left = [...long];
  return short.every((word) => {
    const at = left.indexOf(word);
    if (at >= 0) left.splice(at, 1);
    return at >= 0;
  });
}

const sameName = (a: string | undefined, b: string | undefined) =>
  sameWords(knownWordsOf(a ?? ""), knownWordsOf(b ?? ""));

/** Whether both have an email and it is the same one. */
export const sameEmail = (a: string | null | undefined, b: string | null | undefined) =>
  Boolean(a?.trim()) && a?.trim().toLowerCase() === b?.trim().toLowerCase();

/** Whether two resumes seem to be of one person. */
export const samePerson = (a: Named, b: Named) => sameEmail(a.email, b.email) || sameName(a.name, b.name);

/** Somebody of a company. */
export type Known = { fullName: string; email: string | null };

/** The employees a resume may be of: by the email, which is exact, else by the name. */
export function employeesLike<T extends Known>(employees: T[], resume: Named): T[] {
  const byEmail = employees.filter(({ email }) => sameEmail(email, resume.email));
  return byEmail.length > 0 ? byEmail : employees.filter(({ fullName }) => sameName(fullName, resume.name));
}

/**
 * All whom `employeesLike` may find for any of the people, by the email or by the name: with these alone it answers as
 * with the whole company. For the api, so it keeps no name after the call.
 */
export function likeAnyOf<T extends Known>(employees: T[], people: Named[]): T[] {
  const emails = new Set(people.flatMap(({ email }) => email?.trim().toLowerCase() || []));
  const names = people.map(({ name }) => wordsOf(name ?? ""));
  return employees.filter(({ fullName, email }) => {
    if (email && emails.has(email.trim().toLowerCase())) return true;
    const words = wordsOf(fullName);
    return names.some((name) => sameWords(words, name));
  });
}
