/** What the owner of a link may keep from its readers. */
export const HIDEABLE_PARTS = [
  'phone',
  'email',
  'photo',
  'references',
] as const;
export type HideablePart = (typeof HIDEABLE_PARTS)[number];

/**
 * Hidden unless the owner chooses otherwise: a phone number on an open page is
 * collected by robots, and references are data of other people.
 */
export const HIDDEN_BY_DEFAULT: HideablePart[] = ['phone', 'references'];

const FIELDS_OF_BASICS = { phone: 'phone', email: 'email', photo: 'image' };

/**
 * A JSON Resume document without the hidden parts. The page is made from what
 * is left, so nothing hidden ever reaches a reader's browser.
 */
export function withoutHidden(content: unknown, hidden: string[]): object {
  const document = { ...(content as Record<string, unknown> | null) };
  if (hidden.includes('references')) delete document.references;
  if (document.basics && typeof document.basics === 'object') {
    const basics: Record<string, unknown> = { ...document.basics };
    for (const [part, field] of Object.entries(FIELDS_OF_BASICS)) {
      if (hidden.includes(part)) delete basics[field];
    }
    document.basics = basics;
  }
  return document;
}
