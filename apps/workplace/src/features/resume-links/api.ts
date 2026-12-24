import { ApiError, ResumeLinksService } from "@repo/api-client";
import type { JsonResume } from "../profile-data/model/types";

/** More than any plan allows, so all come in one answer: pages could miss a link that a colleague changes meanwhile. */
const ALL = 500;

export type ResumeLink = Awaited<
  ReturnType<typeof ResumeLinksService.resumeLinksControllerFindPage>
>["items"][number];

/** All links the user answers for: a few of a person, up to hundreds of a company. */
export async function resumeLinks(): Promise<Links> {
  const { items, blocked } = await ResumeLinksService.resumeLinksControllerFindPage(undefined, ALL);
  return { items, blocked };
}

/** A change of the hidden parts that leaves alone what a colleague has just hidden or shown. */
export const hiddenChange = (before: HideablePart[], after: HideablePart[]) => ({
  hide: after.filter((part) => !before.includes(part)),
  show: before.filter((part) => !after.includes(part)),
});

/** The links the user answers for; `blocked` when an admin stopped the user from sharing. */
export type Links = { items: ResumeLink[]; blocked: boolean };
export type HideablePart = ResumeLink["hidden"][number];

/** Who may open a link and what they do not get. */
export type LinkOptions = Pick<ResumeLink, "access" | "hidden" | "anonymous" | "alias">;

/** The template of a link and its settings. */
export type Look = Pick<ResumeLink, "templateId" | "settings">;

/** The resume as readers get it. The api cuts the hidden parts out itself; this is for showing it to the owner. */
export function withoutHidden({ basics, references, ...rest }: JsonResume, hidden: HideablePart[]): JsonResume {
  const { phone, email, image, ...shown } = basics ?? {};
  return {
    ...rest,
    ...(basics && {
      basics: {
        ...shown,
        ...(!hidden.includes("phone") && { phone }),
        ...(!hidden.includes("email") && { email }),
        ...(!hidden.includes("photo") && { image }),
      },
    }),
    ...(!hidden.includes("references") && { references }),
  };
}

/** The links that show a profile to readers, also those of colleagues: not those of somebody stopped from sharing. */
export const openLinksOf = ({ items }: Pick<Links, "items">, profileId: string) =>
  // An api of the previous release does not say: then ask rather once too often
  items.filter((link) => link.opens !== false && link.profileDataId === profileId);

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
