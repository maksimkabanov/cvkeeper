import { JSON_RESUME_LIMITS as L } from '../profile-data/dto/json-resume.dto';
import { storableText } from '../storable-text';
import { profileForModel } from './profile-for-model';
import type {
  Edit,
  ProposedEdit,
  Requirement,
  Tailoring,
  TailoringInput,
} from './resume-tailor';
import { EDITS_MAX, type TailoringAnswer } from './tailoring-schema';
import { mentions, namesIn, numbersOf } from './terms';

/** Why an edit of the model is not shown to the user. */
export type DropReason =
  | 'WRONG_PLACE'
  | 'NO_EVIDENCE'
  | 'NOTHING_NEW'
  | 'TOO_LONG'
  | 'MISSING_REQUIREMENT'
  | 'UNKNOWN_KEYWORD'
  | 'UNPROVEN_NUMBER'
  | 'UNPROVEN_NAME'
  | 'OVER_LIMIT';

export type CheckedTailoring = {
  tailoring: Tailoring;
  dropped: { edit: ProposedEdit; reason: DropReason }[];
};

/** The texts an edit may replace, and how long each may be. */
const REPLACEABLE: [RegExp, number][] = [
  [/^\/basics\/label$/, L.shortText],
  [/^\/basics\/summary$/, L.longText],
  [/^\/(work|projects)\/\d+\/(summary|description)$/, L.longText],
  [/^\/(work|projects)\/\d+\/highlights\/\d+$/, L.highlight],
];
const KEYWORD_LIST = /^(\/(?:work|projects|skills)\/\d+)\/keywords$/;

/** At least a field of `basics` or an entry: a whole section proves nothing. */
export const EVIDENCE = /^\/[^/]+\/[^/]+/;

/** Links between entries: their digits are no facts. */
const NOT_FACTS = new Set(['id', 'workId']);

/** The value a JSON Pointer names; undefined when there is none. */
export function valueAt(document: unknown, pointer: string): unknown {
  if (!pointer.startsWith('/')) return undefined;
  let value = document;
  for (const part of pointer.slice(1).split('/')) {
    const key = part.replaceAll('~1', '/').replaceAll('~0', '~');
    if (typeof value !== 'object' || value === null) return undefined;
    if (!Object.hasOwn(value, key)) return undefined;
    value = (value as Record<string, unknown>)[key];
  }
  return value;
}

/** Every text at any depth of a value, a line each. */
export function textOf(value: unknown): string {
  if (typeof value === 'string') return value;
  if (typeof value !== 'object' || value === null) return '';
  return Object.entries(value)
    .filter(([key]) => !NOT_FACTS.has(key))
    .map(([, item]) => textOf(item))
    .filter(Boolean)
    .join('\n');
}

/**
 * Takes out of an answer what the schema cannot forbid: edits of places that
 * may not change, and facts the profile does not have. What is left may still
 * claim too much ("led", "designed"), so the user sees the evidence.
 */
export function checkAnswer(
  answer: TailoringAnswer,
  { profile, vacancy, wishes }: TailoringInput,
): CheckedTailoring {
  // The same document the model saw: nothing else can be evidence
  const sent = profileForModel(profile);
  const wholeProfile = textOf(sent);
  const asked = `${vacancy}\n${wishes}`;
  const { technologies, ...vacancyRead } = answer.vacancy;

  const provenBy = (pointers: string[]) =>
    [...new Set(pointers)].filter(
      (pointer) =>
        EVIDENCE.test(pointer) && textOf(valueAt(sent, pointer)).trim() !== '',
    );

  const requirements = answer.vacancy.requirements.map(
    (requirement): Requirement => {
      const evidence =
        requirement.status === 'MISSING' ? [] : provenBy(requirement.evidence);
      return {
        ...requirement,
        evidence,
        status: evidence.length ? requirement.status : 'MISSING',
      };
    },
  );
  const met = new Set(
    requirements
      .filter(({ status }) => status !== 'MISSING')
      .map(({ id }) => id),
  );

  const taken = new Set<string>();

  const check = (proposed: ProposedEdit): Edit | DropReason => {
    const text = storableText(proposed.text).trim();
    const evidence = provenBy(proposed.evidence);
    const requirementIds = proposed.requirementIds.filter((id) => met.has(id));
    const edit = { ...proposed, text, evidence, requirementIds };

    if (proposed.kind === 'ADD_KEYWORD') {
      const entry = KEYWORD_LIST.exec(proposed.path)?.[1];
      if (!entry || valueAt(sent, entry) === undefined) return 'WRONG_PLACE';
      const list = valueAt(sent, proposed.path) ?? [];
      if (!Array.isArray(list)) return 'WRONG_PLACE';
      const added = [...taken].filter((key) =>
        key.startsWith(`${proposed.path} `),
      ).length;
      const key = `${proposed.path} ${text.toLowerCase()}`;
      const known = (list as unknown[]).some(
        (item) =>
          typeof item === 'string' && item.toLowerCase() === text.toLowerCase(),
      );
      if (!text || known || taken.has(key)) return 'NOTHING_NEW';
      if (text.length > L.tag || list.length + added >= L.tags)
        return 'TOO_LONG';
      if (!evidence.length) return 'NO_EVIDENCE';
      if (proposed.requirementIds.length && !requirementIds.length)
        return 'MISSING_REQUIREMENT';
      if (!mentions(wholeProfile, text)) return 'UNKNOWN_KEYWORD';
      taken.add(key);
      return { ...edit, before: null };
    }

    const max = REPLACEABLE.find(([path]) => path.test(proposed.path))?.[1];
    const before = valueAt(sent, proposed.path);
    if (max === undefined || typeof before !== 'string' || !before.trim())
      return 'WRONG_PLACE';
    if (!text || text === before.trim() || taken.has(proposed.path))
      return 'NOTHING_NEW';
    if (text.length > max) return 'TOO_LONG';
    if (!evidence.length) return 'NO_EVIDENCE';
    if (proposed.requirementIds.length && !requirementIds.length)
      return 'MISSING_REQUIREMENT';

    const facts = [
      before,
      ...evidence.map((pointer) => textOf(valueAt(sent, pointer))),
    ].join('\n');
    const numbers = new Set(numbersOf(facts));
    if (numbersOf(text).some((number) => !numbers.has(number)))
      return 'UNPROVEN_NUMBER';
    const names = [
      ...technologies.filter((name) => mentions(text, name)),
      ...namesIn(text).filter((name) => mentions(asked, name)),
    ];
    if (names.some((name) => !mentions(facts, name))) return 'UNPROVEN_NAME';
    taken.add(proposed.path);
    return { ...edit, before };
  };

  const edits: Edit[] = [];
  const dropped: CheckedTailoring['dropped'] = [];
  for (const edit of answer.edits) {
    const result = edits.length < EDITS_MAX ? check(edit) : 'OVER_LIMIT';
    if (typeof result === 'string') dropped.push({ edit, reason: result });
    else edits.push(result);
  }
  return {
    tailoring: {
      vacancy: { ...vacancyRead, requirements },
      edits,
      notes: answer.notes,
    },
    dropped,
  };
}
