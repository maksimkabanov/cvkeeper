import { useRef, useState } from "react";
import type { LoadedUntil } from "../../lists/infinite-list";
import { useNavigate, useSearchParams } from "react-router-dom";
import { NONE_SELECTED, withItems, type Selected } from "../../lists/selection";
import { ANY, choiceAskedOf, choiceOf, choiceState, withChoice, type AskedChoice, type ChoiceAction } from "../model/choice";
import type { ProfileDataSummary } from "../model/types";

/** What was chosen last, for who comes back from the next page to change it. */
let kept: { action: ChoiceAction; chosen: Selected } | undefined;

/** The next page calls it before it leads back: after a reload only its address has the ids. */
export function keepChoice(action: ChoiceAction, chosen: Iterable<string>) {
  kept = { action, chosen: new Set(chosen) };
}

/** The choice of profiles in the list. The address tells that it goes on, and may name what for. */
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
  const inAddress = choiceAskedOf(search);
  const asked: AskedChoice | undefined = inAddress && inAddress !== ANY && !allowed(inAddress) ? undefined : inAddress;
  const [chosen, setChosen] = useState(() =>
    kept && (asked === ANY || kept.action === asked) ? kept.chosen : NONE_SELECTED,
  );
  /** Pages of the list are loaded to choose all of a group. */
  const [filling, setFilling] = useState(false);

  /** Counts the choices: pages that come for one that is over choose nothing in the next. */
  const current = useRef(0);
  const clear = () => {
    current.current++;
    setFilling(false);
    setChosen(NONE_SELECTED);
  };

  /** Opens the page of the action with those it fits; all that are chosen wait for who comes back. */
  const goOn = (next: ChoiceAction, ids: string[]) => {
    keepChoice(next, chosen);
    const { page } = choiceOf(next);
    if (page) navigate(page, { state: choiceState(ids) });
  };

  return {
    choosing: asked !== undefined,
    /** What the profiles are chosen for, when the address names it. */
    asked: asked === ANY ? undefined : asked,
    chosen,
    filling,
    start: (first: string[] = []) => {
      clear();
      setChosen(new Set(first));
      setSearch((address) => withChoice(address, ANY));
    },
    clear,
    cancel: () => {
      clear();
      setSearch((address) => withChoice(address, undefined), { replace: true });
    },
    /** Tells later whether this choice still goes on, and not another one. */
    watch: () => {
      const number = current.current;
      return () => number === current.current;
    },
    choose: (ids: string[], on: boolean) => setChosen((before) => withItems(before, ids, on)),
    /** Chooses those of the profiles that `belongs` names, once `enough` of the list is loaded. */
    fill: async (belongs: (profile: ProfileDataSummary) => boolean, enough: (profiles: ProfileDataSummary[]) => boolean) => {
      const number = current.current;
      setFilling(true);
      const loaded = await loadUntil(enough);
      if (number !== current.current) return;
      setFilling(false);
      if (loaded === "failed") return onFail();
      // Another order, employee or search was chosen meanwhile
      if (loaded === "reset") return;
      setChosen((before) =>
        withItems(before, loaded.filter(belongs).map(({ id }) => id), true),
      );
    },
    goOn,
  };
}
