import { useEffect, useState } from "react";
import { LettersService, VacanciesService } from "@repo/api-client";

/**
 * The vacancy a form starts with, so that nobody pastes it twice: `vacancyId` of the list of vacancies, else the one sent
 * last for edits or a letter. Asked for once `wanted`.
 */
export function useLastVacancy(wanted: boolean, vacancyId?: string): string | undefined {
  const [vacancy, setVacancy] = useState<string>();
  useEffect(() => {
    if (!wanted) return;
    let cancelled = false;
    // Without an answer it is pasted
    const asked = vacancyId
      ? VacanciesService.vacanciesControllerOne(vacancyId)
      : LettersService.lettersControllerLastVacancy();
    void asked.then(
      ({ text }) => !cancelled && setVacancy(text || undefined),
      () => {},
    );
    return () => {
      cancelled = true;
    };
  }, [wanted, vacancyId]);
  return vacancy;
}
