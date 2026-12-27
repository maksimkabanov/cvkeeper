import { statusOf } from "../profile-data/api";

/** Message key for a change or a deletion that failed. */
export function passwordProblemOf(error: unknown, action: "password" | "delete" | "google"): string {
  switch (statusOf(error)) {
    case 403:
      return "account.wrongPassword";
    case 429:
      return "account.tooManyAttempts";
    default:
      return `account.${action}.failed`;
  }
}
