import { ApiError, type ResumeLinksService } from "@repo/api-client";
import type { JsonResume } from "../profile-data/model/types";

export type ResumeLink = Awaited<
  ReturnType<typeof ResumeLinksService.resumeLinksControllerFindPage>
>["items"][number];

/** A change of the hidden parts that leaves alone what a colleague has just hidden or shown. */
export const hiddenChange = (before: HideablePart[], after: HideablePart[]) => ({
  hide: after.filter((part) => !before.includes(part)),
  show: before.filter((part) => !after.includes(part)),
});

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

/** Why the api makes no link: an admin stopped the user from sharing, or they have as many as they may. */
export function shareProblemOf(error: unknown): "blocked" | { limit: number } | undefined {
  if (!(error instanceof ApiError) || error.status !== 403) return undefined;
  const body = error.body as { code?: unknown; metric?: unknown; limit?: unknown } | undefined;
  if (body?.code === "SHARING_BLOCKED") return "blocked";
  return body?.code === "LIMIT_REACHED" && body.metric === "links" && typeof body.limit === "number"
    ? { limit: body.limit }
    : undefined;
}

/** The address readers open: a page of the site, not of this app. A link with a name opens by its code too. */
export const linkAddress = ({ code, handleName, name }: Pick<ResumeLink, "code" | "handleName" | "name">) =>
  handleName && name ? namedAddress(handleName, name) : `${window.location.origin}/r/${code}`;

export const namedAddress = (handleName: string, name: string) => `${window.location.origin}/r/${handleName}/${name}`;
