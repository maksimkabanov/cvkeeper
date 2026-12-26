import { useCallback } from "react";
import { useProfileT } from "../profile-data/i18n";
import type { TailoringProblem } from "./model/tailoring-problem";

/** Says why there are no edits, and when to come back. */
export function useProblemText() {
  const { tr, locale } = useProfileT();
  return useCallback(
    ({ key, availableAt }: TailoringProblem) =>
      tr(`tailor.problems.${key}`, {
        date: availableAt
          ? new Intl.DateTimeFormat(locale, { dateStyle: "long", timeStyle: "short" }).format(availableAt)
          : "",
      }),
    [tr, locale],
  );
}
