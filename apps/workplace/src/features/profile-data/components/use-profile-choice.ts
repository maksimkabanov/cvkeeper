import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { NONE_SELECTED, withItems, type Selected } from "../../lists/selection";
import { useSelectAll } from "../../lists/use-select-all";
import { ANY, choiceAskedOf, choiceOf, choiceState, withChoice, type AskedChoice, type ChoiceAction } from "../model/choice";

/** What was chosen last, for who comes back from the next page to change it. */
let kept: { action: ChoiceAction; chosen: Selected } | undefined;

/** The next page calls it before it leads back: after a reload only its address has the ids. */
export function keepChoice(action: ChoiceAction, chosen: Iterable<string>) {
  kept = { action, chosen: new Set(chosen) };
}

/** The choice of profiles in the list. The address tells that it goes on, and may name what for. */
export function useProfileChoice({
  allowed,
  scope,
  onFail,
}: {
  allowed: (action: ChoiceAction) => boolean;
  /** What the list was asked for, see `useSelectAll`. */
  scope: string;
  onFail: () => void;
}) {
  const navigate = useNavigate();
  const [search, setSearch] = useSearchParams();
  const inAddress = choiceAskedOf(search);
  const asked: AskedChoice | undefined = inAddress && inAddress !== ANY && !allowed(inAddress) ? undefined : inAddress;
  const [chosen, setChosen] = useState(() =>
    kept && (asked === ANY || kept.action === asked) ? kept.chosen : NONE_SELECTED,
  );
  const { filling, known, boxOver, reset, watch, find } = useSelectAll(scope);
  const clear = () => {
    reset();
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
    watch,
    known,
    boxOver: (over: Parameters<typeof known>[0]) => boxOver(chosen, over),
    choose: (ids: string[], on: boolean) => setChosen((before) => withItems(before, ids, on)),
    /** Chooses all that the api finds, for the box named `key`. */
    fill: async (ask: () => Promise<{ items: { id: string }[] }>, key?: string) => {
      try {
        const items = await find(ask, key);
        if (items) setChosen((before) => withItems(before, items.map(({ id }) => id), true));
      } catch {
        onFail();
      }
    },
    goOn,
  };
}
