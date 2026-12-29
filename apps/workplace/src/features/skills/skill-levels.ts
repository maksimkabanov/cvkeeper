import { useEffect, useState } from "react";
import { SkillsService } from "@repo/api-client";
import { statusOf } from "../profile-data/api";
import type { ResumeSettings } from "../resumes/model/settings";
import { holdsSkill } from "./pick";
import type { SkillList } from "./model";
import { useHasSkills } from "./use-has-skills";

/** Previews that open together, one for each template, ask once. */
let asking: Promise<SkillList> | undefined;
const latestList = () =>
  (asking ??= SkillsService.skillsControllerFind().finally(() => {
    asking = undefined;
  }));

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
export async function latestLevels({ settings, data }: Request) {
  if (!settings?.skillLevelStyle) return undefined;
  try {
    return levelsIn(data, await latestList());
  } catch (error) {
    // An account of a company, which has no list
    if (statusOf(error) === 403) return undefined;
    throw error;
  }
}

/** The levels to send with a preview; none until they are read. */
export function useSkillLevels({ settings, data }: Request) {
  const wanted = useHasSkills() && settings?.skillLevelStyle !== undefined;
  const [list, setList] = useState<SkillList>();
  useEffect(() => {
    if (!wanted) return;
    let current = true;
    const load = () =>
      void latestList().then(
        (loaded) => current && setList(loaded),
        // The page shows the resume without them; a print asks again
        () => undefined,
      );
    load();
    // Levels are set on another page, maybe in another tab
    window.addEventListener("focus", load);
    return () => {
      current = false;
      window.removeEventListener("focus", load);
    };
  }, [wanted]);
  return wanted && list ? levelsIn(data, list) : undefined;
}
