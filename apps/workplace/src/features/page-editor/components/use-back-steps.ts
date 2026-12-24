import { useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";

type StepState = { formSteps?: number } | null;

/**
 * Gives every open form an entry in the browser's history, so "back" leaves the last form and not
 * the page. Forms closed another way take their entries with them.
 */
export function useBackSteps(depth: number, onBack: (steps: number) => void, enabled: boolean) {
  const location = useLocation();
  const navigate = useNavigate();
  const steps = (location.state as StepState)?.formSteps ?? 0;
  /** The last seen number of entries, to tell "back" of the user from our own moves. */
  const known = useRef(steps);
  /** A move of ours is on its way. */
  const moving = useRef(false);

  const act = useRef({ navigate, onBack, location });
  useEffect(() => {
    act.current = { navigate, onBack, location };
  });

  useEffect(() => {
    const byUser = steps < known.current && !moving.current;
    if (steps !== known.current) moving.current = false;
    known.current = steps;
    if (!enabled || steps === depth || moving.current) return;

    if (byUser && steps < depth) {
      // Later: closing a form finishes its fields at once, which an effect must not do
      queueMicrotask(() => act.current.onBack(depth - steps));
      return;
    }
    moving.current = true;
    if (steps > depth) return void act.current.navigate(depth - steps);
    const { pathname, search } = act.current.location;
    act.current.navigate({ pathname, search }, { state: { formSteps: steps + 1 } });
  }, [depth, steps, enabled]);
}
