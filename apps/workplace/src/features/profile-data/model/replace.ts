import type { ProfileDataService } from "@repo/api-client";

/** What to find and what to put in its place. */
export type ReplaceQuery = Required<
  Omit<
    Parameters<typeof ProfileDataService.profileDataControllerPreviewReplace>[1],
    "profileIds"
  >
>;

/** What the page needs to know of a resume. */
export type ReplaceResume = { id: string; title: string; profileDataId: string };

/** How the resumes page hands the chosen resumes over, as the state of the route. */
export type ReplaceRouteState = { resumeIds: string[] };

/** The resumes chosen before the page opened; undefined means everything. */
export function chosenResumeIds(state: unknown): string[] | undefined {
  const ids = (state as Partial<ReplaceRouteState> | null)?.resumeIds;
  return Array.isArray(ids) && ids.length > 0 ? ids : undefined;
}

/** The profiles the resumes show, each once: resumes may share one. */
export const profileIdsOf = (resumes: Iterable<ReplaceResume>): string[] => [
  ...new Set([...resumes].map(({ profileDataId }) => profileDataId)),
];

/**
 * The chosen resumes as they are now, and the others that change with them
 * because they show the same profiles. `gone` when a chosen one was deleted.
 */
export function resolveChosen<T extends ReplaceResume>(resumes: T[], ids: string[]) {
  const wanted = new Set(ids);
  const chosen = resumes.filter(({ id }) => wanted.has(id));
  const profiles = new Set(profileIdsOf(chosen));
  return {
    chosen,
    shared: resumes.filter((resume) => !wanted.has(resume.id) && profiles.has(resume.profileDataId)),
    gone: chosen.length < wanted.size,
  };
}

export type ReplacePreview = Awaited<
  ReturnType<typeof ProfileDataService.profileDataControllerPreviewReplace>
>;
export type ProfileChanges = ReplacePreview["profiles"][number];
export type TextChange = ProfileChanges["changes"][number];
type Segment = TextChange["segments"][number];

/** Matches the user left out, as `changeKey` names them. */
export type Skipped = ReadonlySet<string>;

export const changeKey = (profileId: string, path: string) => `${profileId}:${path}`;

/** The changes of a profile that can be made: one that breaks a limit cannot. */
export const possibleChanges = (profile: ProfileChanges) =>
  profile.changes.filter((change) => !change.invalid);

/** The changes the user kept, as the API takes them. */
export function chosenChanges(profiles: ProfileChanges[], skipped: Skipped) {
  return profiles
    .map((profile) => ({
      id: profile.id,
      updatedAt: profile.updatedAt,
      paths: possibleChanges(profile)
        .map(({ path }) => path)
        .filter((path) => !skipped.has(changeKey(profile.id, path))),
    }))
    .filter(({ paths }) => paths.length > 0);
}

/** Leaves the given changes of a profile out, or takes them back in. */
export function withChosen(
  skipped: Skipped,
  profileId: string,
  paths: string[],
  chosen: boolean,
): Skipped {
  const next = new Set(skipped);
  for (const path of paths) {
    if (chosen) next.delete(changeKey(profileId, path));
    else next.add(changeKey(profileId, path));
  }
  return next;
}

const CONTEXT = 60;

/** Cuts long texts between matches, so a match in a long summary stays in sight. */
export function shorten(segments: Segment[]): Segment[] {
  return segments.map((segment, index) => {
    if (segment.match) return segment;
    const chars = [...segment.text];
    const first = index === 0;
    const last = index === segments.length - 1;
    if (chars.length <= (first || last ? CONTEXT : 2 * CONTEXT)) return segment;
    const start = first ? "" : chars.slice(0, CONTEXT).join("");
    const end = last ? "" : chars.slice(-CONTEXT).join("");
    return { ...segment, text: `${start}…${end}` };
  });
}

/** Translation keys of the section and the field a path such as `work.0.name` is in. */
export function placeKeys(path: string): { section: string; field: string[] } {
  const names = path.split(".").filter((part) => !/^\d+$/.test(part));
  const section = names[0];
  const field = names[names.length - 1];
  return {
    section:
      // "My projects" is wrong for a project done at a company
      section === "projects"
        ? "profileEditor.sections.work.projects"
        : `profileEditor.sections.${section}.title`,
    field: [
      // `basics.profiles.0.network` is no field of `basics` itself
      ...(names.length === 2 ? [`profileEditor.sections.${section}.labels.${field}`] : []),
      `profileEditor.fields.${field}`,
    ],
  };
}

/** Changes in the order of the editor's sections: the API has them as the database keeps them. */
export function bySection(changes: TextChange[], sections: readonly string[]): TextChange[] {
  const rank = ({ path }: TextChange) => {
    const index = sections.indexOf(path.split(".")[0]);
    return index === -1 ? sections.length : index;
  };
  return [...changes].sort((a, b) => rank(a) - rank(b));
}
