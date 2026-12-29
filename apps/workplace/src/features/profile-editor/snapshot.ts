import { cleanResume } from "../profile-data/model/document";
import { withoutBlankEntries } from "../profile-data/model/entries";
import type { JsonResume } from "../profile-data/model/types";
import type { PrintChoice } from "../resumes/model/print-choice";
import { lookKey } from "../resumes/model/profile-look";

/** The document as it is saved and printed. */
export const toStore = (content: JsonResume) => withoutBlankEntries(cleanResume(content));

/** What would be saved: compared with the last save to tell unsaved changes. */
export const snapshot = (
  title: string,
  project: string,
  employeeId: string | null,
  content: JsonResume,
  look: PrintChoice | undefined,
) =>
  JSON.stringify({
    title: title.trim(),
    project: project.trim(),
    employeeId,
    content: toStore(content),
    look: lookKey(look),
  });
