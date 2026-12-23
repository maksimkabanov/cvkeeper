import { ApiError, ResumeLinksService } from "@repo/api-client";

/** The user's links, all on one page: there are at most a few. */
export const resumeLinks = () => ResumeLinksService.resumeLinksControllerFindPage();

export type ResumeLink = Awaited<ReturnType<typeof resumeLinks>>["items"][number];
/** The user's links; `blocked` when an admin stopped the user from sharing. */
export type Links = { items: ResumeLink[]; blocked: boolean };
export type HideablePart = ResumeLink["hidden"][number];

/** Who may open a link and what they do not get. */
export type LinkOptions = Pick<ResumeLink, "access" | "hidden">;

/** The links that show a profile to readers: none when the user is stopped from sharing. */
export const openLinksOf = ({ items, blocked }: Links, profileId: string) =>
  blocked ? [] : items.filter((link) => link.profileDataId === profileId);

/** Why the api makes no link: an admin stopped the user from sharing, or they have as many as they may. */
export function shareProblemOf(error: unknown): "blocked" | { limit: number } | undefined {
  if (!(error instanceof ApiError) || error.status !== 403) return undefined;
  const body = error.body as { code?: unknown; metric?: unknown; limit?: unknown } | undefined;
  if (body?.code === "SHARING_BLOCKED") return "blocked";
  return body?.code === "LIMIT_REACHED" && body.metric === "links" && typeof body.limit === "number"
    ? { limit: body.limit }
    : undefined;
}

/** The address readers open: a page of the site, not of this app. */
export const linkAddress = (code: string) => `${window.location.origin}/r/${code}`;
