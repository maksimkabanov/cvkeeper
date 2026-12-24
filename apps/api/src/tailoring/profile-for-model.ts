type Json = Record<string, unknown>;

/** The sections that help to tailor a resume; `references` name other people. */
const SECTIONS = [
  'work',
  'projects',
  'skills',
  'education',
  'certificates',
  'languages',
  'volunteer',
  'awards',
  'publications',
  'interests',
] as const;

const isObject = (value: unknown): value is Json =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * What the model gets of a profile: no name, contacts, photo, links or
 * references. Entries and items of lists all stay, blank ones too, so a path in
 * the answer means the same place in the stored document.
 */
export function profileForModel(profile: unknown): Json {
  if (!isObject(profile)) return {};
  const result: Json = {};
  if (isObject(profile.basics)) {
    const { label, summary } = profile.basics;
    result.basics = { label, summary };
  }
  for (const section of SECTIONS) {
    const entries = profile[section];
    if (!Array.isArray(entries)) continue;
    result[section] = (entries as unknown[]).map((entry) => {
      if (!isObject(entry)) return entry;
      const { url: _url, ...rest } = entry;
      return rest;
    });
  }
  return result;
}
