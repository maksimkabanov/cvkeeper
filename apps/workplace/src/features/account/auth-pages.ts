import type { AuthPage } from "@repo/ui/components/auth-card";

/** The addresses of the forms for a visitor who is not signed in. */
export const AUTH_PATHS: Record<AuthPage, string> = {
  login: "/login",
  register: "/register",
  forgot: "/reset-password",
};

const HOME = "/profiles";

/** The parts of a router's location that matter here. */
type Address = {
  pathname: string;
  search: string;
  hash: string;
  state: unknown;
};

/** The form an address is for; `undefined` for a page behind the sign-in. */
export function authPageOf(pathname: string): AuthPage | undefined {
  const path = pathname.replace(/\/+$/, "").toLowerCase();
  return (Object.keys(AUTH_PATHS) as AuthPage[]).find(
    (page) => AUTH_PATHS[page] === path,
  );
}

/**
 * Where a sign-in at this address leads: a page behind the sign-in opens
 * itself, a form the page it was opened from (`state.from`) or the profiles.
 * A form passes its query on: `/register?import=pdf` opens the import.
 */
export function destinationOf(address: Address): string {
  const { pathname, search, hash, state } = address;
  if (!authPageOf(pathname)) return pathname + search + hash;
  const from = (state as { from?: unknown } | null)?.from;
  return typeof from === "string" ? from : HOME + search;
}

/**
 * The shared resume or offer that asked for the sign-in: its page of the site links to a form with its address after `#`, and a
 * move to another form carries it in `state.resume`. No other address is taken, or a link to our form could lead
 * people to any site.
 */
export function sharedResumeOf({ pathname, hash, state }: Omit<Address, "search">): string | undefined {
  if (!authPageOf(pathname)) return undefined;
  const carried = (state as { resume?: unknown } | null)?.resume;
  const address = typeof carried === "string" ? carried : hash.slice(1);
  return /^\/(?:[ro]\/[\w-]+|r\/[\w-]+\/[\w-]+)$/.test(address) ? address : undefined;
}

/**
 * The form to move a signed-out visitor to, or `undefined` to ask for the
 * sign-in right at the address. Only the bare `/workplace`, which is no page
 * of its own, and the site's former sign-up links (`?signup`) move.
 */
export function signedOutRedirect(
  address: Address,
): { to: string; from: string } | undefined {
  const { pathname, hash } = address;
  if (authPageOf(pathname)) return undefined;
  const query = new URLSearchParams(address.search);
  const signUp = query.has("signup");
  const atRoot = /^\/*$/.test(pathname);
  if (!signUp && !atRoot) return undefined;

  query.delete("signup");
  const rest = query.toString();
  return {
    to: signUp ? AUTH_PATHS.register : AUTH_PATHS.login,
    from: (atRoot ? HOME : pathname) + (rest && `?${rest}`) + hash,
  };
}
