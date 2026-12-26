import { useRef, useState } from "react";
import type { LoadedUntil } from "../../lists/infinite-list";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  choiceActionOf,
  choiceOf,
  choiceState,
  withChoice,
  withProfiles,
  type ChoiceAction,
} from "../model/choice";
import type { ProfileDataSummary } from "../model/types";

/** What was chosen last, for who comes back from the next page to change it. */
let kept: { action: ChoiceAction; chosen: ReadonlySet<string> } | undefined;

/** The next page calls it before it leads back: after a reload only its address has the ids. */
export function keepChoice(action: ChoiceAction, chosen: Iterable<string>) {
  kept = { action, chosen: new Set(chosen) };
}

const NONE: ReadonlySet<string> = new Set();

/** The choice of profiles in the list for an action, which the address names. */
export function useProfileChoice({
  allowed,
  loadUntil,
  onFail,
}: {
  allowed: (action: ChoiceAction) => boolean;
  loadUntil: (enough: (profiles: ProfileDataSummary[]) => boolean) => Promise<LoadedUntil<ProfileDataSummary>>;
  onFail: () => void;
}) {
  const navigate = useNavigate();
  const [search, setSearch] = useSearchParams();
  const asked = choiceActionOf(search);
  const action = asked && allowed(asked) ? asked : undefined;
  const [chosen, setChosen] = useState(() => (kept && kept.action === action ? kept.chosen : NONE));
  /** Pages of the list are loaded to choose all of a group. */
  const [filling, setFilling] = useState(false);

  /** Counts the choices: pages that come for one that is over choose nothing in the next. */
  const current = useRef(0);
  const clear = () => {
    current.current++;
    setFilling(false);
    setChosen(NONE);
  };

  const goOn = (next: ChoiceAction, ids: ReadonlySet<string>) => {
    keepChoice(next, ids);
    const { page } = choiceOf(next);
    if (page) navigate(page, { state: choiceState(ids) });
  };

  return {
    action,
    chosen,
    filling,
    /** Starts with nothing chosen. */
    start: (next: ChoiceAction) => {
      clear();
      setSearch((address) => withChoice(address, next));
    },
    cancel: () => {
      clear();
      setSearch((address) => withChoice(address, undefined), { replace: true });
    },
    /** Tells later whether this choice still goes on, and not another one. */
    watch: () => {
      const number = current.current;
      return () => number === current.current;
    },
    choose: (ids: string[], on: boolean) => setChosen((before) => withProfiles(before, ids, on)),
    /** Chooses those of the profiles that `belongs` names, once `enough` of the list is loaded. */
    fill: async (belongs: (profile: ProfileDataSummary) => boolean, enough: (profiles: ProfileDataSummary[]) => boolean) => {
      const number = current.current;
      setFilling(true);
      const loaded = await loadUntil(enough);
      if (number !== current.current) return;
      setFilling(false);
      if (loaded === "failed") return onFail();
      // Another order or another employee was chosen meanwhile
      if (loaded === "reset") return;
      setChosen((before) =>
        withProfiles(before, loaded.filter(belongs).map(({ id }) => id), true),
      );
    },
    goOn,
  };
}
