/** Messengers show about two lines of it. */
const ABOUT_MAX = 200;

type Data = Record<string, unknown>;

const isRecord = (value: unknown): value is Data =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** A text in one line. */
const text = (value: unknown): string =>
  typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '';

/** Cuts a text between words, or a single long word between characters. */
function shorten(value: string, max: number): string {
  if (value.length <= max) return value;
  const start = value.slice(0, max);
  const space = start.lastIndexOf(' ');
  const kept = space > 0 ? start.slice(0, space) : start.slice(0, -1);
  // Without half of an emoji and without a comma before the dots
  return `${kept.replace(/[\p{Cs}\s,.;:–—-]+$/u, '')}…`;
}

/** What the preview of a link says of a resume, which has lost its hidden parts already. */
export function linkPreview(resume: object): {
  name: string;
  label: string;
  about: string;
} {
  const { basics, skills } = resume as Data;
  const { name, label, summary } = isRecord(basics) ? basics : {};
  const skillNames = (Array.isArray(skills) ? skills : [])
    .filter(isRecord)
    // As on the card: the skills of a group say more than its name
    .flatMap(({ name, keywords }) => {
      const inGroup = (Array.isArray(keywords) ? keywords : [])
        .map(text)
        .filter(Boolean);
      return inGroup.length > 0 ? inGroup : [text(name)];
    })
    .filter(Boolean);
  return {
    name: text(name),
    label: text(label),
    about: shorten(text(summary) || skillNames.join(', '), ABOUT_MAX),
  };
}
