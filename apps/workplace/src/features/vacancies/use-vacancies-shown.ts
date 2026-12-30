import { useQuery } from "@tanstack/react-query";
import { VacanciesService } from "@repo/api-client";
import { useTailoringEnabled } from "../tailoring/use-tailoring-enabled";

/**
 * Whether the menu has the page of vacancies: for who may tailor, and for who could once and still has some to delete.
 */
export function useVacanciesShown(): boolean {
  const enabled = useTailoringEnabled();
  const { data: some } = useQuery({
    queryKey: ["vacancies", "some"],
    queryFn: async () => (await VacanciesService.vacanciesControllerPage(1)).items.length > 0,
    enabled: !enabled,
  });
  return enabled || some === true;
}
