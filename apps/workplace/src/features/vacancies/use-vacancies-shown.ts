import { useEffect, useState } from "react";
import { VacanciesService } from "@repo/api-client";
import { useTailoringEnabled } from "../tailoring/use-tailoring-enabled";

/**
 * Whether the menu has the page of vacancies: for who may tailor, and for who could once and still has some to delete.
 */
export function useVacanciesShown(): boolean {
  // Whether tailoring is on does not depend on the profile
  const enabled = useTailoringEnabled("any");
  const [some, setSome] = useState(false);
  useEffect(() => {
    if (enabled) return;
    let cancelled = false;
    void VacanciesService.vacanciesControllerPage(1).then(
      ({ items }) => !cancelled && setSome(items.length > 0),
      () => {},
    );
    return () => {
      cancelled = true;
    };
  }, [enabled]);
  return enabled || some;
}
