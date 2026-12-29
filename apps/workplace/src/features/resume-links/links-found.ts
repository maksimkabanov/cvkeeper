import type { ResumeLink } from "./api";

/** The links whose profile or employee has every word of the search, in any order and case. */
export function linksFound<Item extends Pick<ResumeLink, "profileDataTitle" | "employeeName">>(
  links: Item[],
  query: string,
): Item[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return links.filter(({ profileDataTitle, employeeName }) => {
    const text = `${profileDataTitle} ${employeeName ?? ""}`.toLowerCase();
    return words.every((word) => text.includes(word));
  });
}
