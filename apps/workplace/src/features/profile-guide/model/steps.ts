import { hasSection } from "../../profile-data/model/entries";
import type { JsonResume } from "../../profile-data/model/types";

/** What the guide asks for, in its order: the sections every resume needs. */
export const GUIDE_SECTIONS = ["basics", "work", "education", "skills"] as const;
export type GuideSection = (typeof GUIDE_SECTIONS)[number];

/** The guide through a first profile ends with the resume itself. */
export const GUIDE_STEPS = [...GUIDE_SECTIONS, "ready"] as const;
export type GuideStep = (typeof GUIDE_STEPS)[number];

export const isGuideStep = (value: string | null): value is GuideStep =>
  (GUIDE_STEPS as readonly (string | null)[]).includes(value);

export const isGuideSection = (value: string): value is GuideSection =>
  (GUIDE_SECTIONS as readonly string[]).includes(value);

/** What a resume is weak without, with the step that asks for it. */
const ADVICE = {
  name: "basics",
  label: "basics",
  contacts: "basics",
  summary: "basics",
  work: "work",
  education: "education",
  skills: "skills",
} as const satisfies Record<string, GuideSection>;
export type Advice = keyof typeof ADVICE;

export const stepOfAdvice = (advice: Advice): GuideSection => ADVICE[advice];

/** What the resume still lacks. Projects done on one's own may stand in for jobs. */
export function adviceFor(content: JsonResume): Advice[] {
  const { name, label, summary, email, phone } = content.basics ?? {};
  const has = (text: string | undefined) => Boolean(text?.trim());
  const isThere: Record<Advice, boolean> = {
    name: has(name),
    label: has(label),
    contacts: has(email) || has(phone),
    summary: has(summary),
    work: hasSection(content, "work") || hasSection(content, "projects"),
    education: hasSection(content, "education"),
    skills: hasSection(content, "skills"),
  };
  return (Object.keys(ADVICE) as Advice[]).filter((advice) => !isThere[advice]);
}

/** Whether a step has what it asks for. The words about oneself are often written last, so the basics do without. */
export const isStepDone = (content: JsonResume, step: GuideSection): boolean =>
  adviceFor(content).every((advice) => advice === "summary" || stepOfAdvice(advice) !== step);
