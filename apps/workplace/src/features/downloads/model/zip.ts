import { zipSync } from "fflate";

/** A file of an archive. */
export type ZippedFile = { name: string; data: Uint8Array<ArrayBuffer> };

/** The first day the format knows: when a file was made says nothing. */
const MADE = new Date(1980, 0, 1);

/** A ZIP archive of files that are compressed inside already, such as PDFs: they are stored as they are. */
export function zip(files: ZippedFile[]): Blob {
  const names = uniqueNames(files.map((file) => file.name));
  const archive = zipSync(Object.fromEntries(files.map(({ data }, index) => [names[index], data])), { level: 0, mtime: MADE });
  return new Blob([archive], { type: "application/zip" });
}

/** Adds a number to a name that is there already; systems that ignore the case would keep only one of them. */
export function uniqueNames(names: string[]): string[] {
  const taken = new Set<string>();
  return names.map((name) => {
    const dot = name.lastIndexOf(".");
    const [base, extension] = dot > 0 ? [name.slice(0, dot), name.slice(dot)] : [name, ""];
    let unique = name;
    for (let number = 2; taken.has(unique.toLowerCase()); number++) unique = `${base} (${number})${extension}`;
    taken.add(unique.toLowerCase());
    return unique;
  });
}
