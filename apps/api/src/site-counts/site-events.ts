/** What is counted before anyone has an account. */
export const SITE_EVENTS = ['visit', 'signUpForm'] as const;
export type SiteEvent = (typeof SITE_EVENTS)[number];

/**
 * Where a visit may come from. The browser picks one (`visitSource` of
 * `@repo/api-client/site-counts`) and sends nothing else, so the list also
 * bounds the rows of a day. `direct`: the browser did not say.
 */
export const VISIT_SOURCES = [
  'direct',
  'linkedin',
  'google',
  'otherSearch',
  'ai',
  'facebook',
  'instagram',
  'x',
  'reddit',
  'telegram',
  'whatsapp',
  'youtube',
  'github',
  'other',
] as const;
export type VisitSource = (typeof VISIT_SOURCES)[number];
