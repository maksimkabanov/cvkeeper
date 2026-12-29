import type { SkillsService } from "@repo/api-client";

export type SkillList = Awaited<ReturnType<typeof SkillsService.skillsControllerFind>>;
export type Skill = SkillList["skills"][number];
export type SkillGroup = SkillList["groups"][number];

/** From the lowest; their names are `skills.levels.<level>`. */
export const SKILL_LEVELS = [1, 2, 3, 4, 5] as const;

/** The list as it is shown: the skills of each group, then those that are in none. */
export function arrangeSkills({ skills, groups }: SkillList) {
  const byId = new Map(skills.map((skill) => [skill.id, skill]));
  const grouped = new Set(groups.flatMap(({ skillIds }) => skillIds));
  return {
    groups: groups.map((group) => ({ group, skills: group.skillIds.flatMap((id) => byId.get(id) ?? []) })),
    ungrouped: skills.filter(({ id }) => !grouped.has(id)),
  };
}
