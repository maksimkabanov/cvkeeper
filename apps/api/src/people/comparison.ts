import { namedSkills } from '../skills/named-skills';
import { SKILL_NAME_MAX } from '../skills/skills.dto';
import type { ComparedSkillDto } from './comparison.dto';
import { lastUse, monthsCovered } from './experience';
import { skillKey, skillPattern } from './patterns';
import type { EmployeeProfileRow, EntryRow } from './people-query';
import { highest, type Rated, ratedFinder } from './rated-skills';

/** An employee with all that is known of their technologies. */
export type Known = {
  profiles: Pick<EmployeeProfileRow, 'skills' | 'entries'>[];
  rated: (Rated & { proposedLevel: number | null })[];
};

const listOf = (value: unknown): unknown[] =>
  Array.isArray(value) ? value : [];

const entriesOf = ({ profiles }: Known): EntryRow[] =>
  profiles.flatMap(({ entries }) => entries ?? []);

/** The names and the keywords of the section of skills. */
const listedIn = ({ profiles }: Known): unknown[] =>
  profiles.flatMap(({ skills }) =>
    listOf(skills).flatMap((entry) => {
      if (typeof entry !== 'object' || entry === null) return [];
      const { name, keywords } = entry as Record<string, unknown>;
      return [name, ...listOf(keywords)];
    }),
  );

/** Reads one technology of any employee. */
export function skillReader(name: string, now: Date) {
  const pattern = new RegExp(skillPattern(name), 'i');
  // Copies of a profile repeat the same words
  const known = new Map<string, boolean>();
  const isIt = (word: unknown): boolean => {
    if (typeof word !== 'string') return false;
    let is = known.get(word);
    if (is === undefined) {
      is = pattern.test(word);
      known.set(word, is);
    }
    return is;
  };
  const findRated = ratedFinder(name);

  return (person: Known): ComparedSkillDto => {
    const entries = entriesOf(person).filter(({ keywords }) =>
      listOf(keywords).some(isIt),
    );
    const rated = findRated(person.rated);
    const { current, date } = lastUse(entries, now);
    return {
      level: highest(rated.map(({ level }) => level)),
      proposedLevel: highest(rated.map(({ proposedLevel }) => proposedLevel)),
      named: entries.length > 0 || listedIn(person).some(isIt),
      months: monthsCovered(entries, now),
      current,
      lastUsed: date,
    };
  };
}

/** The technologies of these people, those of most of them first. */
export function commonSkills(people: Known[]): string[] {
  const found = new Map<string, { name: string; count: number }>();
  for (const { profiles, rated } of people) {
    const named = namedSkills(
      profiles.map(({ skills, entries }) => ({
        skills,
        keywords: (entries ?? []).flatMap(({ keywords }) => listOf(keywords)),
      })),
    );
    const own = new Map(
      [...named, ...rated].map(({ key, name }) => [key, name]),
    );
    for (const [key, name] of own) {
      // A sentence is no skill
      if (name.length > SKILL_NAME_MAX) continue;
      const skill = found.get(key) ?? { name, count: 0 };
      skill.count += 1;
      found.set(key, skill);
    }
  }
  return [...found.values()]
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .map(({ name }) => name);
}

/** Without other spellings of what is there already. */
export function withoutRepeats(
  names: string[],
  taken: readonly string[] = [],
): string[] {
  const keys = new Set(taken.map(skillKey));
  return names.filter((name) => {
    const key = skillKey(name);
    if (keys.has(key)) return false;
    keys.add(key);
    return true;
  });
}
