import type { VacanciesService } from "@repo/api-client";

export type Vacancy = Awaited<ReturnType<typeof VacanciesService.vacanciesControllerPage>>["items"][number];

/** Goes with the address of a form for edits or a letter: the form opens with the text of this vacancy. */
export const forVacancy = (id: string) => ({ vacancyId: id });

export const vacancyOf = (state: unknown): string | undefined =>
  typeof state === "object" && state !== null && "vacancyId" in state && typeof state.vacancyId === "string"
    ? state.vacancyId
    : undefined;
