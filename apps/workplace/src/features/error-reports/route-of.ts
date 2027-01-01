/**
 * The page as a pattern: the address without the language and `/workplace`,
 * and every part that is not a plain word (an id) as `:id`.
 */
export function routeOf(pathname: string): string {
  const inApp = pathname.replace(/^(\/[\w-]+)?\/workplace(?=\/|$)/i, "");
  const parts = inApp
    .split("/")
    .filter(Boolean)
    .map((part) => (/^[a-z-]{1,30}$/.test(part) ? part : ":id"));
  return `/${parts.join("/")}`.slice(0, 120);
}
