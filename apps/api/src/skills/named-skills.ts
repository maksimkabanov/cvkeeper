import { skillKey } from '../people/patterns';

/** What a profile says of skills; the document is not trusted to have the right types. */
export type NamingProfile = {
  skills: unknown;
  /** Technologies of jobs and projects. */
  keywords: unknown;
};

export type NamedSkill = { key: string; name: string; groups: string[] };

const listOf = (value: unknown): unknown[] =>
  Array.isArray(value) ? value : [];

const textOf = (value: unknown): string =>
  typeof value === 'string' ? value.trim() : '';

/**
 * Every skill the profiles name, once whatever its spelling, as the first of
 * them writes it. An entry of `skills` with keywords is a group of them, one
 * without is a skill itself.
 */
export function namedSkills(profiles: NamingProfile[]): NamedSkill[] {
  const found = new Map<string, NamedSkill>();
  const add = (value: unknown, group = '') => {
    const name = textOf(value);
    const key = skillKey(name);
    if (!key) return;
    const skill = found.get(key) ?? { key, name, groups: [] };
    found.set(key, skill);
    if (group && !skill.groups.includes(group)) skill.groups.push(group);
  };
  for (const { skills } of profiles) {
    for (const entry of listOf(skills)) {
      if (typeof entry !== 'object' || entry === null) continue;
      const { name, keywords } = entry as Record<string, unknown>;
      const inside = listOf(keywords).filter(textOf);
      if (inside.length === 0) add(name);
      for (const keyword of inside) add(keyword, textOf(name));
    }
  }
  for (const { keywords } of profiles) {
    for (const keyword of listOf(keywords)) add(keyword);
  }
  return [...found.values()];
}
