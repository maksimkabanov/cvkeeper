import { schemaAt } from "../profile-data/model/schema";
import type { JsonResume } from "../profile-data/model/types";
import { arrangeSkills, type Skill, type SkillList } from "./model";

/** How much of them a resume takes. */
export const SKILLS_ROOM = {
  entries: schemaAt(["skills"])?.maxItems ?? Infinity,
  keywords: schemaAt(["skills", 0, "keywords"])?.maxItems ?? Infinity,
};

/** Skills chosen to stand in one entry of the resume. */
export type Picked = { group: string; names: string[] };

/** Spelled the same but for case, spaces, dots and dashes, as the api compares names. */
const plain = (name: string) => name.toLowerCase().replace(/[\s._-]+/g, "");

export const holdsSkill = (names: readonly string[], { spellings }: Pick<Skill, "spellings">) =>
  names.some((name) => spellings.includes(plain(name)));

export type SkillEntry = NonNullable<JsonResume["skills"]>[number];

export const entryOf = (content: JsonResume, group: string): SkillEntry | undefined =>
  content.skills?.find(({ name }) => name !== undefined && plain(name) === plain(group));

/** `names` after those that are there, as far as there is room; none twice. */
export function withSkills(keywords: readonly string[], names: readonly string[], room: number): string[] {
  const known = new Set(keywords.map(plain));
  // `add` answers with the set, so each name passes once
  const fresh = names.filter((name) => !known.has(plain(name)) && known.add(plain(name)));
  return [...keywords, ...fresh.slice(0, Math.max(room - keywords.length, 0))];
}

/** Puts what was chosen into one entry, which takes the name of the group when it has none. */
export function fillEntry(entry: SkillEntry, picked: readonly Picked[], room: number): SkillEntry {
  const chosen = picked.filter(({ names }) => names.length > 0);
  const name = entry.name?.trim() || (chosen.length === 1 && chosen[0].group) || undefined;
  return {
    ...entry,
    ...(name && { name }),
    keywords: withSkills(entry.keywords ?? [], chosen.flatMap(({ names }) => names), room),
  };
}

/** Puts what was chosen into the entries of these names, and makes those the resume lacks. */
export function putSkills(
  content: JsonResume,
  picked: readonly Picked[],
  { entries, keywords }: { entries: number; keywords: number },
): JsonResume {
  const skills = [...(content.skills ?? [])];
  for (const { group, names } of picked) {
    if (names.length === 0) continue;
    const index = skills.findIndex((entry) => entry === entryOf({ skills }, group));
    if (index >= 0) {
      const entry = skills[index];
      skills[index] = { ...entry, keywords: withSkills(entry.keywords ?? [], names, keywords) };
    } else if (skills.length < entries) {
      skills.push({ name: group, keywords: withSkills([], names, keywords) });
    }
  }
  return { ...content, skills };
}

/** The whole list in a resume that has no skills yet; those without a group go under `other`. */
export function allSkills(content: JsonResume, list: SkillList, other: string): JsonResume {
  const { groups, ungrouped } = arrangeSkills(list);
  const named = (group: string, skills: readonly Skill[]): Picked => ({ group, names: skills.map(({ name }) => name) });
  return putSkills(content, [...groups.map(({ group, skills }) => named(group.name, skills)), named(other, ungrouped)], SKILLS_ROOM);
}
