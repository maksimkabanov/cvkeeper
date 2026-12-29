import { isJsonObject } from '../json-object';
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

/**
 * What the model gets of a profile: no name, contacts, photo, links or
 * references. Entries and items of lists all stay, blank ones too, so a path in
 * the answer means the same place in the stored document.
 */
export function profileForModel(profile: unknown): Json {
  if (!isJsonObject(profile)) return {};
  const result: Json = {};
  if (isJsonObject(profile.basics)) {
    const { label, summary } = profile.basics;
    result.basics = { label, summary };
  }
  for (const section of SECTIONS) {
    const entries = profile[section];
    if (!Array.isArray(entries)) continue;
    result[section] = (entries as unknown[]).map((entry) => {
      if (!isJsonObject(entry)) return entry;
      const { url: _url, ...rest } = entry;
      return rest;
    });
  }
  return result;
}
