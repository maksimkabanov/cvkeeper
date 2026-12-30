import { useQuery } from "@tanstack/react-query";
import { LettersService, VacanciesService } from "@repo/api-client";

/**
 * The vacancy a form starts with, so that nobody pastes it twice: `vacancyId` of the list of vacancies, else the one sent
 * last for edits or a letter. Asked for once `wanted`.
 */
export function useLastVacancy(wanted: boolean, vacancyId?: string): string | undefined {
  // Without an answer it is pasted
  const { data } = useQuery({
    queryKey: ["vacancies", "start", vacancyId ?? "last"],
    queryFn: async () =>
      (await (vacancyId ? VacanciesService.vacanciesControllerOne(vacancyId) : LettersService.lettersControllerLastVacancy())).text ?? null,
    enabled: wanted,
    // The form takes the first text it gets: never the last one of an earlier visit
    gcTime: 0,
  });
  return data || undefined;
}
