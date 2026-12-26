import { routeOf } from "../error-reports/describe-error";

/** The parts of an address that tell what the page shows; the others may hold what was typed. */
const SHOWN = ["guide", "view", "section"];

/**
 * The page feedback is about, as the api takes it: ids are `:id`, and of the
 * query only what names the open mode or section is kept.
 */
export function feedbackPageOf(pathname: string, search: string): string {
  const query = new URLSearchParams(search);
  const shown = SHOWN.map((name) => [name, query.get(name) ?? ""] as const).find(([, value]) =>
    /^[a-zA-Z]{1,30}$/.test(value),
  );
  return routeOf(pathname) + (shown ? `?${shown[0]}=${shown[1]}` : "");
}
