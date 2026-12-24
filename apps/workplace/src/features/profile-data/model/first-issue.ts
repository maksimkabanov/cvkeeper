import { sectionOfIssue } from "./employer-projects";
import type { JsonResume } from "./types";
import type { ResumeIssue } from "./validate";

/**
 * The issue to fix first and the section that shows it: one of the open
 * section, then by the order of `sections`. An issue outside of every section
 * (`meta`) comes last, without a section. `undefined` when there is none.
 */
export function firstIssue<Section extends string>(
  content: JsonResume,
  issues: readonly ResumeIssue[],
  sections: readonly Section[],
  open: Section,
): { issue: ResumeIssue; section?: Section } | undefined {
  for (const section of [open, ...sections]) {
    const issue = issues.find(({ path }) => sectionOfIssue(content, path) === section);
    if (issue) return { issue, section };
  }
  return issues.length > 0 ? { issue: issues[0] } : undefined;
}
