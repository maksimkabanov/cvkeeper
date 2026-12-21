/**
 * Turns the dates other resume tools write (`Apr 2022`, `04/2022`,
 * `15.04.2022`) into JSON Resume dates: `YYYY-MM-DD`, `YYYY-MM` or `YYYY`.
 * Words such as "Present" are not dates: an ongoing period has no end date.
 */
export type DateFix = {
  value: string;
  /** Day and month could not be told apart, only the year is kept. */
  partial?: boolean;
};

/**
 * Month names by the first three letters, in the languages of the interface; by four where three are not enough: the
 * French `juin` and `juillet`.
 */
const MONTHS: Record<string, number> = {};
const NAMES = [
  ["jan", "янв", "ene"],
  ["feb", "фев", "fev", "fév"],
  ["mar", "мар"],
  ["apr", "апр", "abr", "avr"],
  ["may", "май", "мая", "mai"],
  ["jun", "июн", "juin"],
  ["jul", "июл", "juil"],
  ["aug", "авг", "ago", "aoû", "aou"],
  ["sep", "сен", "set"],
  ["oct", "окт", "out"],
  ["nov", "ноя"],
  ["dec", "дек", "dic", "déc", "dez"],
];
NAMES.forEach((names, index) => names.forEach((name) => (MONTHS[name] = index + 1)));


const pad = (value: number) => String(value).padStart(2, "0");

/** The month of a name such as `Apr`, `April`, `апреля`, `abr.`. */
function monthOf(word: string): number | undefined {
  const letters = word.toLowerCase().replace(/\.$/, "");
  if (letters.length < 3) return undefined;
  return MONTHS[letters.slice(0, 4)] ?? MONTHS[letters.slice(0, 3)];
}

/** A JSON Resume date from its parts, or `null` if the parts are not a date. */
function build(year: number, month?: number, day?: number): string | null {
  if (year < 1000 || year > 2999) return null;
  if (month === undefined) return String(year);
  if (month < 1 || month > 12) return null;
  if (day === undefined) return `${year}-${pad(month)}`;
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return `${year}-${pad(month)}-${pad(day)}`;
}

const asDate = (value: string | null): DateFix | null =>
  value === null ? null : { value };

/** Reads a date written by people or other tools; `null` if it cannot. */
export function normalizeDate(raw: string): DateFix | null {
  const text = raw.trim().replace(/\s+/g, " ");

  // ISO dates, also with a time or without leading zeros: 2022-4-5T10:00
  let match = /^(\d{4})(?:-(\d{1,2})(?:-(\d{1,2}))?)?(?:[T ]\d.*)?$/.exec(text);
  if (match) {
    const [, year, month, day] = match;
    return asDate(build(+year, month ? +month : undefined, day ? +day : undefined));
  }

  // Year first: 2022/04, 2022.04, 2022/04/15
  match = /^(\d{4})[./](\d{1,2})(?:[./](\d{1,2}))?$/.exec(text);
  if (match) {
    const [, year, month, day] = match;
    return asDate(build(+year, +month, day ? +day : undefined));
  }

  // Month and year: 04/2022, 4.2022, 04-2022
  match = /^(\d{1,2})[./-](\d{4})$/.exec(text);
  if (match) return asDate(build(+match[2], +match[1]));

  // Day, month and year: 15.04.2022 is day first; 04/15/2022 may be either
  match = /^(\d{1,2})([./-])(\d{1,2})\2(\d{4})$/.exec(text);
  if (match) {
    const [, first, separator, second, year] = match;
    if (separator === ".") return asDate(build(+year, +second, +first));
    if (+first > 12) return asDate(build(+year, +second, +first));
    if (+second > 12) return asDate(build(+year, +first, +second));
    if (first === second) return asDate(build(+year, +first, +first));
    const value = build(+year);
    return value === null ? null : { value, partial: true };
  }

  // Month names: Apr 2022, April, 2022, 15 Apr 2022, Apr 15, 2022, 2022 Apr, abril de 2022
  const words = text.replace(/,/g, " ").split(" ").filter(Boolean);
  const numbers = words.filter((word) => /^\d+$/.test(word));
  const names = words.filter((word) => !/^\d+$/.test(word) && word.toLowerCase() !== "de");
  const year = numbers.find((word) => word.length === 4);
  const day = numbers.find((word) => word.length <= 2);
  if (names.length === 1 && year && numbers.length === (day ? 2 : 1)) {
    const month = monthOf(names[0]);
    if (month !== undefined) return asDate(build(+year, month, day ? +day : undefined));
  }
  return null;
}

/**
 * The date of a field as the user left it: `Apr 2022` becomes `2022-04`.
 * Text that is not a date, or whose day and month cannot be told apart, is
 * kept as typed, so the user sees the issue and decides.
 */
export function normalizeDateInput(value: string): string {
  const fix = normalizeDate(value);
  return fix && !fix.partial ? fix.value : value;
}
