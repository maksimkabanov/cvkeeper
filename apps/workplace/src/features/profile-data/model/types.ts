import type { ProfileDataService } from "@repo/api-client";

/** A profile data record as the API returns it. */
export type ProfileData = Awaited<
  ReturnType<typeof ProfileDataService.profileDataControllerFindOne>
>;

/** What the list of profile data shows of a record (`GET .../profile-data`). */
export type ProfileDataSummary = Awaited<
  ReturnType<typeof ProfileDataService.profileDataControllerFindPage>
>["items"][number];

/** A JSON Resume document, typed by the generated API client. */
export type JsonResume = Parameters<
  typeof ProfileDataService.profileDataControllerCreate
>[0]["content"];

/** A path into a JSON document: object keys and array indexes. */
export type Path = readonly (string | number)[];

/** `work[2].highlights[0]`: the way issues are keyed and shown. */
export function pathKey(path: Path): string {
  return path.reduce<string>((key, part) => {
    if (typeof part === "number") return `${key}[${part}]`;
    return key ? `${key}.${part}` : part;
  }, "");
}

/** Whether a key made by `pathKey` is of `path` itself or of something inside of it. */
export function isWithin(key: string, path: Path): boolean {
  const outer = pathKey(path);
  return key === outer || key.startsWith(`${outer}.`) || key.startsWith(`${outer}[`);
}

/** The path of a key made by `pathKey`: `work[2].name` → `["work", 2, "name"]`. */
export function parsePath(key: string): Path {
  const path: (string | number)[] = [];
  for (const [, name, index] of key.matchAll(/([^.[\]]+)|\[(\d+)\]/g)) {
    path.push(index !== undefined ? Number(index) : name);
  }
  return path;
}
