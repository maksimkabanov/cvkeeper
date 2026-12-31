import { skillKey, skillPattern } from './patterns';

/** A skill of an employee with a level. */
export type Rated = { key: string; name: string; level: number | null };

/** The rated skills a name stands for: "Java" is also in "Java 17", but one of its own comes first. */
export function ratedFinder(name: string) {
  const key = skillKey(name);
  const pattern = new RegExp(skillPattern(name), 'i');
  return <T extends Rated>(rated: T[]): T[] => {
    const own = rated.filter((skill) => skill.key === key);
    return own.length > 0
      ? own
      : rated.filter((skill) => pattern.test(skill.name));
  };
}

/** The highest of the levels that are set. */
export function highest(levels: (number | null)[]): number | null {
  const set = levels.flatMap((level) => level ?? []);
  return set.length > 0 ? Math.max(...set) : null;
}
