/** Characters file systems do not take in a name. */
const UNSAFE = /[\\/:*?"<>|\p{Cc}]+/gu;

/**
 * A file name for a printed profile: the person and their role, as the one who
 * gets the file should see them. The title and the project are the user's own
 * notes; the title is used only when the document has neither.
 */
export function profilePdfName({ title, content }: { title: string; content: object }): string {
  const { basics } = content as { basics?: { name?: string; label?: string } };
  return pdfFileName([basics?.name, basics?.label].filter(Boolean).join(" - ") || title);
}

/** The same for an anonymous resume: never the title, which may name the person. */
export const anonymousPdfName = (content: object) => profilePdfName({ title: "", content });

/** A file name for a downloaded resume: its title, else `resume`. */
export function pdfFileName(title: string): string {
  const base = title.replace(UNSAFE, " ").replace(/\s+/g, " ").trim();
  const short = base.slice(0, 100).replace(/\p{Cs}/gu, "");
  // Initials end with a dot
  return `${short.replace(/[\s.]+$/, "") || "resume"}.pdf`;
}
