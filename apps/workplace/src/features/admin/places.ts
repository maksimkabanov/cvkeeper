export type Side = "user" | "admin";

const START: Record<Side, string> = { user: "/profiles", admin: "/admin" };

/** With the account, as another one may sign in in the same tab. */
const keyOf = (side: Side, accountId: string) => `cvkeeper.place.${side}.${accountId}`;

/** Remembers the page the switch is used on. */
export function rememberPlace(side: Side, accountId: string, address: string): void {
  try {
    sessionStorage.setItem(keyOf(side, accountId), address);
  } catch {
    // The switch then opens the first page
  }
}

/** The page of this tab that was open when the switch was last used there, or the first one. */
export function placeOf(side: Side, accountId: string): string {
  try {
    return sessionStorage.getItem(keyOf(side, accountId)) ?? START[side];
  } catch {
    return START[side];
  }
}
