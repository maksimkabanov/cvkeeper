import { useCallback, useEffect, useRef, useState } from "react";
import { SkillsService } from "@repo/api-client";
import type { SkillList } from "./model";

/** The skills of the user. Every change answers with the whole list, which `change` shows. */
export function useSkills() {
  const [list, setList] = useState<SkillList>();
  const [failed, setFailed] = useState(false);
  /** Grows with every request: an answer to an earlier one is out of date. */
  const version = useRef(0);

  const load = useCallback(async () => {
    const asked = ++version.current;
    setFailed(false);
    try {
      const loaded = await SkillsService.skillsControllerFind();
      if (asked === version.current) setList(loaded);
    } catch {
      if (asked === version.current) setFailed(true);
    }
  }, []);
  useEffect(() => void load(), [load]);

  /** Rejects when the api refuses the change. */
  const change = useCallback(async (request: () => PromiseLike<SkillList>) => {
    const asked = ++version.current;
    const changed = await request();
    if (asked === version.current) setList(changed);
  }, []);

  return { list, failed, reload: () => void load(), change };
}
