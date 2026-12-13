/** Characters file systems do not take in a name. */
const UNSAFE = /[\\/:*?"<>|\p{Cc}]+/gu;

/** A file name for a downloaded resume: its title, else `resume`. */
export function pdfFileName(title: string): string {
  const base = title.replace(UNSAFE, " ").replace(/\s+/g, " ").trim();
  return `${base.slice(0, 100).trim() || "resume"}.pdf`;
}
