import { useEffect, useState } from "react";
import { LettersService } from "@repo/api-client";

/** The vacancy the user sent last, for edits or a letter, so that nobody pastes it twice. Asked for once `wanted`. */
export function useLastVacancy(wanted: boolean): string | undefined {
  const [vacancy, setVacancy] = useState<string>();
  useEffect(() => {
    if (!wanted) return;
    let cancelled = false;
    // Without an answer it is pasted
    void LettersService.lettersControllerLastVacancy().then(
      ({ text }) => !cancelled && setVacancy(text || undefined),
      () => {},
    );
    return () => {
      cancelled = true;
    };
  }, [wanted]);
  return vacancy;
}
