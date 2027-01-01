import { useCallback } from "react";
import { useProfileT } from "../profile-data/i18n";
import type { TailoringProblem } from "./model/tailoring-problem";

/** Says why there are no edits, no letter or nothing picked, and when to come back. */
export function useProblemText(of: "tailor" | "letter" | "pick" = "tailor") {
  const { tr, locale } = useProfileT();
  return useCallback(
    ({ key, availableAt }: TailoringProblem) =>
      tr([`${of}.problems.${key}`, `tailor.problems.${key}`], {
        date: availableAt
          ? new Intl.DateTimeFormat(locale, { dateStyle: "long", timeStyle: "short" }).format(availableAt)
          : "",
      }),
    [tr, locale, of],
  );
}
