export type TagLimits = { maxTags?: number; maxLength?: number };

export type TagProblem =
  | { kind: "tooMany"; limit: number }
  | { kind: "tooLong"; limit: number }
  | { kind: "duplicate"; tag: string };

/** Splits typed or pasted text into tags: commas, semicolons and new lines. */
export function splitTags(text: string): string[] {
  return text
    .split(/[,;\n\r\t]+/)
    .map((tag) => tag.trim())
    .filter(Boolean);
}

/** Puts new tags at a place of the list. What cannot be added is `refused`, with the last reason. */
export function insertTags(
  tags: readonly string[],
  added: readonly string[],
  place: number,
  { maxTags, maxLength }: TagLimits,
): { tags: string[]; refused: string[]; problem?: TagProblem } {
  const next = [...tags];
  const refused: string[] = [];
  let at = Math.min(place, tags.length);
  let problem: TagProblem | undefined;
  for (const tag of added) {
    const reason = problemOf(tag);
    if (reason) {
      problem = reason;
      refused.push(tag);
    } else {
      next.splice(at, 0, tag);
      at += 1;
    }
  }
  return { tags: next, refused, problem };

  function problemOf(tag: string): TagProblem | undefined {
    if (maxTags !== undefined && next.length >= maxTags) return { kind: "tooMany", limit: maxTags };
    if (maxLength !== undefined && tag.length > maxLength) return { kind: "tooLong", limit: maxLength };
    const known = next.some((existing) => existing.toLowerCase() === tag.toLowerCase());
    return known ? { kind: "duplicate", tag } : undefined;
  }
}
