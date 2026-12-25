import { ApiError, type OffersService } from "@repo/api-client";
import { limitReachedOf, statusOf } from "../../profile-data/api";

export type Offer = Awaited<ReturnType<typeof OffersService.offersControllerFindOne>>;
export type OfferSummary = Awaited<ReturnType<typeof OffersService.offersControllerFindPage>>["items"][number];
export type OfferPerson = Offer["people"][number];

/** As the api allows. */
export const PEOPLE_MAX = 20;
export const DAYS_MAX = 366;

export type OfferState = "draft" | "open" | "over" | "closed" | "blocked";

/** What a client finds under the address of an offer now. */
export function offerStateOf(
  { status, expiresAt, opens }: Pick<OfferSummary, "status" | "expiresAt" | "opens">,
  now = new Date(),
): OfferState {
  if (status === "DRAFT") return "draft";
  if (status === "CLOSED") return "closed";
  if (new Date(expiresAt) <= now) return "over";
  return opens ? "open" : "blocked";
}

/** The page of an offer on the site. `#draft` lets the page renew the session of a manager who looks at a draft. */
export const offerAddress = (code: string) => `${window.location.origin}/o/${code}`;
export const previewAddress = (code: string) => `${offerAddress(code)}#draft`;

const twoDigits = (part: number) => String(part).padStart(2, "0");

/** The day of a moment where the user is, as a date field takes it. */
export function dayOf(moment: string | Date): string {
  const date = new Date(moment);
  return `${date.getFullYear()}-${twoDigits(date.getMonth() + 1)}-${twoDigits(date.getDate())}`;
}

/** The last second of a day where the user is: an offer is valid through the day it names. */
export const endOf = (day: string) => new Date(`${day}T23:59:59`).toISOString();

/** The ids with one moved up (-1) or down (1). */
export function moved(ids: string[], id: string, by: -1 | 1): string[] {
  const from = ids.indexOf(id);
  const other = ids[from + by];
  if (from < 0 || other === undefined) return ids;
  return ids.map((current) => (current === id ? other : current === other ? id : current));
}

/** The text that says why the api refused a change of an offer. */
export function offerProblemOf(error: unknown): { key: string; values?: { limit: number } } {
  const limit = limitReachedOf(error, "offers");
  if (limit !== undefined) return { key: "company.offers.problems.limit", values: { limit } };
  const code = error instanceof ApiError ? (error.body as { code?: unknown } | undefined)?.code : undefined;
  if (code === "SHARING_BLOCKED") return { key: "share.blocked.text" };
  if (code === "OFFER_EMPTY") return { key: "company.offers.problems.empty" };
  if (code === "OFFER_FULL") return { key: "company.offers.problems.full", values: { limit: PEOPLE_MAX } };
  if (code === "OFFERS_TOO_LARGE") return { key: "company.offers.problems.tooLarge" };
  if (statusOf(error) === 404) return { key: "company.offers.problems.gone" };
  if (statusOf(error) === 400) return { key: "company.offers.problems.invalid" };
  return { key: "profiles.errorGeneric" };
}
