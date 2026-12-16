/**
 * Find and replace in the text of a JSON Resume document. Pure functions: the
 * service reads the documents, validates the results and stores them.
 */

export type ReplaceOptions = {
  find: string;
  replacement: string;
  matchCase: boolean;
  wholeWords: boolean;
};

/** A piece of a text: as it is, or a match that is to be replaced. */
export type TextSegment = { text: string; match: boolean };

/**
 * Why a replaced value is left out instead of stored: the list already holds
 * it, or nothing is left of it.
 */
export type Removal = 'duplicate' | 'empty';

export type TextChange = {
  /** Where the value is, e.g. `work.0.highlights.2`. */
  path: string;
  /** Name of the list entry the value belongs to, e.g. the company. */
  entry: string | null;
  segments: TextSegment[];
  removal: Removal | null;
};

type Json = Record<string, unknown>;

/**
 * Fields that hold text a person wrote. Anything else (links, emails, phones,
 * dates, the photo, ids, account names) is never searched. A new text field
 * of the document has to be added here.
 */
const TEXT_FIELDS = new Set([
  'address',
  'area',
  'awarder',
  'city',
  'description',
  'entity',
  'fluency',
  'institution',
  'issuer',
  'label',
  'language',
  'level',
  'location',
  'name',
  'network',
  'organization',
  'position',
  'publisher',
  'reference',
  'region',
  'score',
  'studyType',
  'summary',
  'title',
  'type',
]);
/** Lists of sentences; the same one twice is left to the user. */
const LINE_LISTS = new Set(['highlights']);
/** Lists of short names, where a duplicate makes no sense. */
const TAG_LISTS = new Set(['keywords', 'courses', 'roles']);
/** Parts of the document that are not shown to a reader. */
const SKIPPED = new Set(['meta']);

/** The field that names an entry of a section, the first one filled in. */
const NAME_FIELDS = [
  'name',
  'organization',
  'institution',
  'title',
  'language',
  'network',
];

const isObject = (value: unknown): value is Json =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const WORD_CHAR = /[\p{L}\p{N}\p{M}_]/u;

/** The source of a pattern that finds `text`, taken literally. */
function literal(text: string, wholeWords: boolean): string {
  let source = text.replace(/[\\^$.*+?()[\]{}|/]/g, '\\$&');
  if (wholeWords) {
    // An end that is no word character (`.NET`, `C++`) has no word boundary.
    const word = '[\\p{L}\\p{N}\\p{M}_]';
    const chars = [...text];
    if (WORD_CHAR.test(chars[0])) source = `(?<!${word})${source}`;
    if (WORD_CHAR.test(chars[chars.length - 1])) source += `(?!${word})`;
  }
  return source;
}

/**
 * The pattern of the text to find. When the replacement holds that text
 * (`React` in `React.js`), a replacement already in place matches as a whole:
 * otherwise `React.js` would become `React.js.js`.
 */
export function findPattern({
  find,
  replacement,
  matchCase,
  wholeWords,
}: ReplaceOptions): RegExp {
  const flags = matchCase ? 'gu' : 'giu';
  const source = literal(find, wholeWords);
  return new RegExp(source, flags).test(replacement)
    ? new RegExp(`${literal(replacement, wholeWords)}|${source}`, flags)
    : new RegExp(source, flags);
}

/**
 * Cuts a text at the matches of `pattern`. One that already reads as the
 * replacement is no match: there is nothing to change in it.
 */
export function segmentsOf(
  text: string,
  pattern: RegExp,
  replacement: string,
): TextSegment[] {
  const segments: TextSegment[] = [];
  let end = 0;
  for (const match of text.matchAll(pattern)) {
    if (match[0] === replacement) continue;
    if (match.index > end) {
      segments.push({ text: text.slice(end, match.index), match: false });
    }
    segments.push({ text: match[0], match: true });
    end = match.index + match[0].length;
  }
  if (end < text.length) {
    segments.push({ text: text.slice(end), match: false });
  }
  return segments;
}

/**
 * Replaces the text in a copy of `content`: everywhere, or only in the values
 * `only` names by path. Returns the copy and what changed in it.
 */
export function replaceText(
  content: unknown,
  options: ReplaceOptions,
  only?: ReadonlySet<string>,
): { content: unknown; changes: TextChange[] } {
  const pattern = findPattern(options);
  const changes: TextChange[] = [];

  /** The value after the replacement; undefined when it does not change. */
  const replaced = (value: unknown, path: string) => {
    if (typeof value !== 'string' || (only && !only.has(path))) return;
    const segments = segmentsOf(value, pattern, options.replacement);
    const after = segments
      .map(({ text, match }) => (match ? options.replacement : text))
      .join('');
    return after === value ? undefined : { after, segments };
  };

  const visitList = (
    list: unknown[],
    path: string,
    entry: string | null,
    unique: boolean,
  ): unknown[] => {
    const results = list.map((value, index) => ({
      value,
      path: `${path}.${index}`,
      change: replaced(value, `${path}.${index}`),
    }));
    // Values that stay as they are win over replaced ones.
    const taken = new Set(
      results.filter(({ change }) => !change).map(({ value }) => value),
    );
    return results.flatMap(({ value, path, change }) => {
      if (!change) return [value];
      const { after, segments } = change;
      let removal: Removal | null = null;
      if (after.trim() === '') removal = 'empty';
      else if (unique && taken.has(after)) removal = 'duplicate';
      changes.push({ path, entry, segments, removal });
      taken.add(after);
      return removal ? [] : [after];
    });
  };

  const visitObject = (
    object: Json,
    path: string,
    entry: string | null,
  ): Json => {
    const result: Json = {};
    for (const [key, value] of Object.entries(object)) {
      const at = path ? `${path}.${key}` : key;
      if (SKIPPED.has(at)) {
        result[key] = value;
      } else if (isObject(value)) {
        result[key] = visitObject(value, at, entry);
      } else if (Array.isArray(value)) {
        if (LINE_LISTS.has(key) || TAG_LISTS.has(key)) {
          result[key] = visitList(value, at, entry, TAG_LISTS.has(key));
        } else {
          result[key] = value.map((item: unknown, index) =>
            isObject(item)
              ? visitObject(item, `${at}.${index}`, nameOf(item))
              : item,
          );
        }
      } else {
        // `entity` of a project done at a place of work mirrors its company.
        const mirrored = key === 'entity' && typeof object.workId === 'string';
        const change =
          TEXT_FIELDS.has(key) && !mirrored ? replaced(value, at) : undefined;
        if (!change) {
          result[key] = value;
          continue;
        }
        const removal = change.after.trim() === '' ? 'empty' : null;
        changes.push({ path: at, entry, segments: change.segments, removal });
        if (!removal) result[key] = change.after;
      }
    }
    return result;
  };

  if (!isObject(content)) return { content, changes };
  const result = visitObject(content, '', null);
  mirrorCompanyNames(result, changes);
  return { content: result, changes };
}

function nameOf(item: Json): string | null {
  for (const field of NAME_FIELDS) {
    const value = item[field];
    if (typeof value === 'string' && value.trim() !== '') return value;
  }
  return null;
}

/** Gives projects of a renamed company its new name as their `entity`. */
function mirrorCompanyNames(content: Json, changes: TextChange[]): void {
  const { work, projects } = content;
  if (!Array.isArray(work) || !Array.isArray(projects)) return;
  for (const { path } of changes) {
    const index = /^work\.(\d+)\.name$/.exec(path)?.[1];
    if (index === undefined) continue;
    const company = (work as Json[])[Number(index)];
    if (typeof company.id !== 'string') continue;
    for (const project of projects as unknown[]) {
      if (!isObject(project) || project.workId !== company.id) continue;
      if (company.name === undefined) delete project.entity;
      else project.entity = company.name;
    }
  }
}
