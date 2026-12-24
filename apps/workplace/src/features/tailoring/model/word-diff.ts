export type DiffPart = { text: string; changed: boolean };

/** Words and the spaces between them, so joining the parts gives the text back. */
const tokensOf = (text: string) => text.match(/\s+|[^\s]+/g) ?? [];

/** Above it the table would take long; a summary has at most some 500 words. */
const CELLS_MAX = 4_000_000;

function joined(tokens: string[], kept: boolean[]): DiffPart[] {
  const parts: DiffPart[] = [];
  tokens.forEach((text, index) => {
    const last = parts[parts.length - 1];
    const changed = !kept[index];
    if (last?.changed === changed) last.text += text;
    else parts.push({ text, changed });
  });
  return parts;
}

/** Both texts in parts: what `after` has no more of `before`, and what is new in it. */
export function diffWords(before: string, after: string): { before: DiffPart[]; after: DiffPart[] } {
  const a = tokensOf(before);
  const b = tokensOf(after);
  const keptA = a.map(() => false);
  const keptB = b.map(() => false);
  if (a.length * b.length <= CELLS_MAX) {
    // The longest common subsequence, from the end
    const width = b.length + 1;
    const common = new Uint16Array((a.length + 1) * width);
    for (let i = a.length - 1; i >= 0; i -= 1) {
      for (let j = b.length - 1; j >= 0; j -= 1) {
        common[i * width + j] =
          a[i] === b[j]
            ? common[(i + 1) * width + j + 1] + 1
            : Math.max(common[(i + 1) * width + j], common[i * width + j + 1]);
      }
    }
    let i = 0;
    let j = 0;
    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) {
        keptA[i] = true;
        keptB[j] = true;
        i += 1;
        j += 1;
      } else if (common[(i + 1) * width + j] >= common[i * width + j + 1]) i += 1;
      else j += 1;
    }
  }
  return { before: joined(a, keptA), after: joined(b, keptB) };
}
