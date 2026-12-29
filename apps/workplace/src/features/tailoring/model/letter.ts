import type { LettersService } from "@repo/api-client";
import { vacancyOf } from "../../vacancies/model";
import { isActive } from "../../waiting/use-wait-notice";

export type Letters = Awaited<ReturnType<typeof LettersService.lettersControllerOf>>;
export type LetterSummary = Letters["items"][number];
export type Letter = Awaited<ReturnType<typeof LettersService.lettersControllerLetter>>;

/** Goes with the address of the letters: opens the form also when there are letters. */
export const ASKS_FOR_LETTER = { asksForLetter: true } as const;

const asksForLetter = (state: unknown): boolean =>
  typeof state === "object" && state !== null && "asksForLetter" in state;

/** Goes with the address of the letters: opens this one. */
export const opensLetter = (id: string) => ({ letterId: id });

const letterOf = (state: unknown): string | undefined =>
  typeof state === "object" && state !== null && "letterId" in state && typeof state.letterId === "string"
    ? state.letterId
    : undefined;

/** What the page opens with, by what came with its address. */
export function openedBy(state: unknown): Opened {
  if (asksForLetter(state) || vacancyOf(state) !== undefined) return "form";
  const id = letterOf(state);
  return id === undefined ? undefined : { id };
}

/** What the user has opened: the form, a letter, or nothing yet. */
export type Opened = "form" | { id: string } | undefined;

type Shown =
  | { step: "waiting"; job: LetterSummary }
  | { step: "letter"; id: string }
  /** `failed`: the last request, when it gave no letter. */
  | { step: "form"; failed?: LetterSummary };

/** What the page shows; `items` come newest first. */
export function shownOf(items: LetterSummary[], opened: Opened): Shown {
  const job = items.find(isActive);
  if (job) return { step: "waiting", job };
  const written = items.filter(({ status }) => status === "DONE");
  if (typeof opened === "object" && written.some(({ id }) => id === opened.id)) return { step: "letter", id: opened.id };
  const [last] = items;
  if (opened !== "form" && last?.status === "DONE") return { step: "letter", id: last.id };
  return { step: "form", failed: last?.status === "FAILED" ? last : undefined };
}
