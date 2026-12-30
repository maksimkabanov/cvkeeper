import { type QueryClient, useQuery } from "@tanstack/react-query";
import { statusOf } from "../profile-data/api";
import type { ResumeSettings } from "../resumes/model/settings";
import { holdsSkill } from "./pick";
import type { SkillList } from "./model";
import { skillsQuery } from "./skills-query";
import { useHasSkills } from "./use-has-skills";

/** What the renderer shows after the skills of this resume. Of those only, or a PDF would count as another one after any change of the list. */
export function levelsIn(data: object, { skills }: Pick<SkillList, "skills">) {
  const listed: unknown = "skills" in data ? data.skills : undefined;
  const names = (Array.isArray(listed) ? listed : []).flatMap((entry): unknown[] => [
    entry?.name,
    ...(Array.isArray(entry?.keywords) ? entry.keywords : []),
  ]);
  const named = names.filter((name) => typeof name === "string");
  const levels = skills.flatMap((skill) =>
    skill.level !== null && holdsSkill(named, skill) ? [{ names: skill.spellings, level: skill.level }] : [],
  );
  return levels.length > 0 ? levels : undefined;
}

type Request = { settings?: ResumeSettings; data: object };

/** The levels to send with a print; rejects when they cannot be read, as the PDF would lack them. */
export async function latestLevels(client: QueryClient, { settings, data }: Request) {
  if (!settings?.skillLevelStyle) return undefined;
  try {
    return levelsIn(data, await client.fetchQuery(skillsQuery));
  } catch (error) {
    // An account of a company, which has no list
    if (statusOf(error) === 403) return undefined;
    throw error;
  }
}

/** The levels to send with a preview; none until they are read. */
export function useSkillLevels({ settings, data }: Request) {
  const wanted = useHasSkills() && settings?.skillLevelStyle !== undefined;
  // Without it the page shows the resume without levels. They are set on another page, maybe in another tab
  const { data: list } = useQuery({ ...skillsQuery, enabled: wanted, refetchOnWindowFocus: true });
  return wanted && list ? levelsIn(data, list) : undefined;
}
