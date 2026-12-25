import type { ResumeLanguage } from '../resume-settings/resume-settings.dto';

/** A name and what a reader sees instead; empty while nobody has decided. */
export type NameShown = { name: string; shownAs: string };

export type AnonymizeOptions = {
  /** Stands instead of the name of the person; empty for the initials. */
  alias: string;
  /** What the company has decided about names of clients and employers. */
  clientNames: NameShown[];
  /** The company that sends the resume: its own name is no secret. */
  companyName: string;
  language?: ResumeLanguage;
};

/** Stands in a text for a company nobody has described yet. */
const SOME_CLIENT: Record<ResumeLanguage, string> = {
  en: 'a client',
  es: 'un cliente',
  fr: 'un client',
  pt: 'um cliente',
  ru: 'клиент',
};

/** Lead to the person or to a client, whatever they are of. */
const DROPPED = new Set(['url']);
const NO_TEXTS = new Set(['id', 'workId', 'startDate', 'endDate', 'date']);

type Data = Record<string, unknown>;

const isRecord = (value: unknown): value is Data =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const records = (value: unknown): Data[] =>
  Array.isArray(value) ? value.filter(isRecord) : [];

/** A name in one line, written in one way. */
const nameOf = (value: unknown): string =>
  typeof value === 'string'
    ? value.normalize('NFC').replace(/\s+/g, ' ').trim()
    : '';

export const keyOf = (name: string) => nameOf(name).toLowerCase();

const TITLE = /^(?:(?:ph|b|m)\.? ?(?:d|sc|a|eng|ed)\.?|esq\.?|jr\.?|sr\.?)$/i;

/** A name without titles after a comma: `Jane Doe, PMP`, but `Doe, Jane`. */
const withoutTitles = (name: string) => {
  const [first, ...rest] = name.split(',').map((part) => part.trim());
  // Of a name in capitals it cannot be told: better too much than a name left
  const isTitle = (part: string) =>
    TITLE.test(part) || (/\p{Ll}/u.test(first) && !/\p{Ll}/u.test(part));
  return [first, ...rest.filter((part) => !isTitle(part))]
    .filter(Boolean)
    .join(' ');
};

const initialsOf = (name: string) =>
  name
    .split(' ')
    .map((part) => /[\p{L}\p{N}]/u.exec(part)?.[0].toUpperCase())
    .filter(Boolean)
    .map((letter) => `${letter}.`)
    .join(' ');

const escaped = (text: string) =>
  text.replace(/[\\^$.*+?()[\]{}|/]/g, '\\$&').replace(/ /g, '\\s+');

const START = '(?<![\\p{L}\\p{N}\\p{M}_])';
const END = '(?![\\p{L}\\p{N}\\p{M}_])';

/**
 * A pattern of the ways a text may name the person: any of their names, alone
 * or several in a row in any order, with an initial between them.
 */
function patternOfPerson(name: string): string | undefined {
  const words = name.split(' ').filter(Boolean);
  // A name typed without capitals has them in texts
  const plain = !/\p{Lu}/u.test(name);
  const isName = (word: string) =>
    /^\P{L}*\p{L}[\p{L}\p{M}]/u.test(word) &&
    (plain || !/^\P{L}*\p{Ll}/u.test(word));
  const names = words
    .filter(isName)
    .flatMap((word) => [word, ...word.split('-')])
    .map((word) => word.replace(/^[^\p{L}]+|[^\p{L}\p{M}]+$/gu, ''))
    .filter((word) => word.length > 1);
  if (names.length === 0) return undefined;
  const written = names.flatMap((word) => [
    ...(plain ? [] : [word]),
    word.toUpperCase(),
    word.toLowerCase().replace(/(^|[-'’])\p{L}/gu, (c) => c.toUpperCase()),
  ]);
  const one = alternatives(written);
  // `van der`, which alone names nobody
  const between = words.filter((word) => !isName(word)).map(escaped);
  const joint = ['\\p{Lu}\\.', ...between].join('|');
  return `(?:${one})${END}(?:[\\s-]+(?:(?:${joint})\\s+)*(?:${one})${END})*`;
}

/** The longest first, as the first that fits is taken. */
const alternatives = (names: string[]) =>
  [...new Set(names)]
    .filter(Boolean)
    .sort((a, b) => b.length - a.length)
    .map(escaped)
    .join('|');

const EMAIL =
  /(?<![\p{L}\p{N}.+_-])[\p{L}\p{N}.+_-]+@[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)+/gu;
const LINK = /(?:https?:\/\/|www\.)[^\s()<>\],;]+/gi;
/** A page of a person written without a scheme. */
const ACCOUNT =
  /(?<![\w.-])(?:[\w-]+\.)*(?:behance|bitbucket|facebook|github|gitlab|habr|hh|instagram|linkedin|medium|stackoverflow|t|telegram|x|xing)\.(?:com|io|me|net|org|ru)\/[^\s()<>\],;]+/gi;
/** With ten digits or more, or `+10 000 000` would be one. */
const PHONE = /(?<![\w+])\+(?:\d[\s().-]*){9,14}\d(?!\d)/g;
/** `(912) 555-4321`, `8 916 123-45-67`. */
const LOCAL_PHONE =
  /(?<![\w+])(?:\d[\s-])?\(?\d{3}\)?[\s-]\d{3}-\d{2}-?\d{2}(?!\d)/g;
/** `01.02.2020`, `02/2020`: the start of a date, which looks like a phone. */
const NO_DATE = '(?!(?:\\d{1,2}[./-])?\\d{1,2}[./-](?:19|20)\\d{2}(?!\\d))';
/** Phones as they are written inside of a country, which no amount looks like. */
const NATIONAL_PHONE = new RegExp(
  `(?<![\\p{L}\\p{N}_+]|\\d[.,:/-])(?:${[
    // `89161234567`
    '[78][3489]\\d{9}',
    // `06 12 34 56 78`, `020 7946 0958`, `0171/123456`
    `${NO_DATE}\\(?0\\d(?:\\)?[\\s./-]{0,2}\\d){7,9}`,
    // `612 34 56 78`
    '[6-9]\\d{2}(?:\\s\\d{2}){3}',
    // `(11) 91234-5678`, but not `(15) 2014-2020`
    '\\(\\d{2}\\)\\s?(?!(?:19|20)\\d{2}-(?:19|20)\\d{2})\\d{4,5}-\\d{4}',
    '\\d{2}\\s9\\d{4}-\\d{4}',
  ].join('|')})(?![./-]?\\d)`,
  'gu',
);
/** After a word that tells what it is, any number long enough: `tel. 612 345 678`. */
const NAMED_PHONE = new RegExp(
  `(?<=(?<!\\p{L})(?:cell|celular|m[oó]vil|mobile|phone|t[eé]l|tel[eé]fono|telefone|t[eé]l[eé]phone|tfno|whatsapp|моб|тел|телефон)[^\\p{L}\\d\\n]{0,4})${NO_DATE}\\(?\\d(?:[\\s()./-]{0,2}\\d){8,13}(?![./-]?\\d)`,
  'giu',
);

/** Patterns of the contacts the document holds, however they look. */
function contactsOf(basics: Data): RegExp[] {
  const texts = [
    basics.url,
    ...records(basics.profiles).flatMap(({ url, username }) => [url, username]),
  ]
    .map((value) =>
      nameOf(value)
        .replace(/^(https?:\/\/)?(www\.)?/i, '')
        .replace(/^@|\/$/g, ''),
    )
    .filter((value) => value.length > 3);
  const digits = nameOf(basics.phone).replace(/\D/g, '').slice(-9);
  return [
    ...(texts.length > 0
      ? [new RegExp(`${START}@?(?:${alternatives(texts)})${END}`, 'giu')]
      : []),
    ...(digits.length > 5
      ? [
          new RegExp(
            `(?<!\\d)\\+?(?:\\(?\\d{1,3}[\\s().-]*)?\\(?${[...digits].join('[\\s().-]*')}(?!\\d)`,
            'g',
          ),
        ]
      : []),
  ];
}

/** Takes the contacts out that are written into a text. */
const contactsRemover = (basics: Data) => {
  const patterns = [
    EMAIL,
    LINK,
    ACCOUNT,
    ...contactsOf(basics),
    PHONE,
    LOCAL_PHONE,
    NATIONAL_PHONE,
    NAMED_PHONE,
  ];
  return (text: string) => {
    const left = patterns.reduce(
      (rest, pattern) => rest.replace(pattern, ''),
      text,
    );
    return left === text
      ? text
      : left
          .replace(/\(\s*\)/g, '')
          .replace(/ {2,}/g, ' ')
          .trim();
  };
};

/**
 * Replaces whole words, all in one pass, so that what was put in is not
 * replaced again. Letters must match in case: `Target` is a client, a `target`
 * is not.
 */
function replacer(
  names: Map<string, string>,
  person: { pattern?: string; shownAs: string },
  onUse: (name: string) => void,
): (text: string) => string {
  // Names of companies first: one may hold the name of the person
  const sources = [alternatives([...names.keys()]), person.pattern];
  const source = sources.filter(Boolean).join('|');
  if (!source) return (text) => text;
  const pattern = new RegExp(`${START}(?:${source})${END}`, 'gu');
  return (text) =>
    text.normalize('NFC').replace(pattern, (match) => {
      const name = nameOf(match);
      const shownAs = names.get(name);
      if (shownAs === undefined) return person.shownAs;
      onUse(name);
      return shownAs;
    });
}

type Change = (text: string) => string;

/** Changes the texts of a value, however deep, and leaves links out. */
function mapTexts(value: unknown, change: Change, tags = change): unknown {
  if (typeof value === 'string') return change(value);
  if (Array.isArray(value)) {
    return value.map((item) => mapTexts(item, change, tags));
  }
  if (!isRecord(value)) return value;
  return Object.fromEntries(
    Object.entries(value)
      .filter(([field]) => !DROPPED.has(field))
      .map(([field, item]) => [
        field,
        NO_TEXTS.has(field)
          ? item
          : mapTexts(item, field === 'keywords' ? tags : change, tags),
      ]),
  );
}

/**
 * A JSON Resume document without what names the person or a client, and the
 * names of companies found in it. Only the sections named here are shown: a new
 * one stays hidden until it is added. Publications and references are left
 * out, as a title is enough to find its author.
 *
 * A name inside a text is found only when it is written as in its own field, so
 * people must look at the result (declensions, nicknames, products, skills).
 */
export function anonymize(
  content: unknown,
  { alias, clientNames, companyName, language = 'en' }: AnonymizeOptions,
): { data: Data; names: NameShown[] } {
  const document = isRecord(content) ? content : {};
  const basics = isRecord(document.basics) ? document.basics : {};
  const person = withoutTitles(nameOf(basics.name));
  const shownName = nameOf(alias) || initialsOf(person);

  const decided = new Map([[keyOf(companyName), nameOf(companyName)]]);
  for (const { name, shownAs } of clientNames) {
    if (shownAs) decided.set(keyOf(name), shownAs);
  }

  const found = new Map<string, NameShown>();
  const find = (name: string) => {
    const key = keyOf(name);
    if (key && !found.has(key)) {
      found.set(key, { name, shownAs: decided.get(key) ?? '' });
    }
  };
  const described = new Map(
    [{ name: companyName, shownAs: nameOf(companyName) }, ...clientNames]
      .filter(({ shownAs }) => shownAs)
      .map(({ name, shownAs }) => [nameOf(name), shownAs]),
  );
  const all = new Map(described);
  for (const name of [
    ...records(document.work).map((job) => nameOf(job.name)),
    ...records(document.projects).map((project) => nameOf(project.entity)),
    ...records(document.awards).map((award) => nameOf(award.awarder)),
  ]) {
    find(name);
    if (name) {
      all.set(name, decided.get(keyOf(name)) ?? SOME_CLIENT[language]);
    }
  }

  const withoutContacts = contactsRemover(basics);
  const changeOf = (names: Map<string, string>): Change => {
    const replace = replacer(
      names,
      { pattern: patternOfPerson(person), shownAs: shownName },
      find,
    );
    return (text) => replace(withoutContacts(text));
  };
  const withoutNames = changeOf(all);
  /** An employer nobody has described may also be a vendor: AWS, Oracle. */
  const withoutDescribed = changeOf(described);
  const mapSection = (value: unknown, change: Change) =>
    // Technologies have names of companies and of people: Oracle, Swift
    mapTexts(value, change, withoutContacts);

  /** Entries whose `field` is the name of a company. */
  const ofCompanies = (value: unknown, field: string) =>
    records(value).map((entry) => {
      const { [field]: name, ...rest } = entry;
      const shown = decided.get(keyOf(nameOf(name)));
      return {
        ...(mapSection(rest, withoutNames) as Data),
        ...(shown && { [field]: shown }),
      };
    });

  const location = isRecord(basics.location) ? basics.location : {};
  const { city, region, countryCode } = location;
  const data = {
    basics: {
      name: shownName,
      label: mapSection(basics.label, withoutNames),
      summary: mapSection(basics.summary, withoutNames),
      location: { city, region, countryCode },
    },
    work: ofCompanies(document.work, 'name'),
    projects: ofCompanies(document.projects, 'entity'),
    awards: ofCompanies(document.awards, 'awarder'),
    volunteer: mapSection(document.volunteer, withoutNames),
    education: mapSection(document.education, withoutDescribed),
    certificates: mapSection(document.certificates, withoutDescribed),
    interests: mapSection(document.interests, withoutDescribed),
    skills: mapTexts(document.skills, withoutContacts),
    languages: mapTexts(document.languages, withoutContacts),
  };
  return { data, names: [...found.values()] };
}
