import { formatDuration, formatRange, totalMonths } from './dates';
import { networkIcon } from './icons';
import { LABELS, type Labels } from './labels';
import type { RenderSettings } from './settings';

/*
 * What templates see. The renderer gets resume data straight from the
 * client, unvalidated, so this module reads it defensively: anything that is
 * not of the expected type is left out instead of failing the render. Every
 * string still goes through Handlebars escaping; links and images are also
 * limited to safe schemes here.
 */

export interface Profile {
  network: string;
  username: string;
  url: string | null;
  /** Text to show: the username, else the link without its scheme. */
  label: string;
  /** Icon name for the `icon` helper. */
  icon: string;
}

export interface ProjectView {
  name: string;
  description: string;
  url: string | null;
  dates: string | null;
  roles: string[];
  highlights: string[];
  keywords: string[];
}

export interface WorkView {
  name: string;
  position: string;
  url: string | null;
  location: string;
  dates: string | null;
  summary: string;
  highlights: string[];
  /** Technologies used at this place of work (`work[].keywords`). */
  keywords: string[];
  /** Projects linked to this entry by `projects[].workId`. */
  projects: ProjectView[];
}

export interface EducationView {
  institution: string;
  area: string;
  studyType: string;
  dates: string | null;
  score: string;
  courses: string[];
}

/** One entry of a generic section (certificates, awards, ...). */
export interface ItemView {
  title: string;
  subtitle: string;
  dates: string | null;
  summary: string;
  url: string | null;
  highlights: string[];
}

export interface ExtraSection {
  key: string;
  title: string;
  items: ItemView[];
}

export interface ResumeView {
  basics: {
    name: string;
    label: string;
    /** Only when the photo is shown and is an http(s) URL or PNG/JPEG data URL. */
    image: string | null;
    email: string;
    phone: string;
    url: string | null;
    /** The website without its scheme, to show as text. */
    urlLabel: string;
    summary: string;
    location: string;
    profiles: Profile[];
  };
  /** Skill names, when no skill has keywords: shown as one list of tags. */
  skillTags: string[];
  /** Skills with keywords: shown as groups. */
  skillGroups: { name: string; level: string; keywords: string[] }[];
  work: WorkView[];
  /** Total work experience, e.g. `15 years 1 month`. */
  workDuration: string | null;
  /** The user's own projects: those not linked to a work entry. */
  projects: ProjectView[];
  education: EducationView[];
  /** `English (Upper-Intermediate)` and so on. */
  languages: string[];
  extras: ExtraSection[];
  labels: Labels;
  settings: RenderSettings;
  /** Classes for the template's root element. */
  rootClass: string;
}

type Data = Record<string, unknown>;

const isRecord = (value: unknown): value is Data =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const text = (value: unknown): string =>
  typeof value === 'string' ? value.trim() : '';

const records = (value: unknown): Data[] =>
  Array.isArray(value) ? value.filter(isRecord) : [];

const texts = (value: unknown): string[] =>
  Array.isArray(value) ? value.map(text).filter(Boolean) : [];

const join = (parts: string[], separator = ', ') =>
  parts.filter(Boolean).join(separator);

/** The URL itself if it is http(s), mailto: or tel:, else `null`. */
export function safeUrl(value: unknown): string | null {
  const url = text(value);
  return /^(https?:\/\/|mailto:|tel:)/i.test(url) ? url : null;
}

const SAFE_IMAGE = /^(https:\/\/|data:image\/(png|jpe?g);base64,)/i;

/** `https://hh.ru/resume/x` → `hh.ru/resume/x`, for links shown as text. */
const displayUrl = (url: string) =>
  url.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '');

export function buildView(
  data: unknown,
  settings: RenderSettings,
  now: Date = new Date(),
): ResumeView {
  const resume: Data = isRecord(data) ? data : {};
  const language = settings.language;
  const basics: Data = isRecord(resume.basics) ? resume.basics : {};
  const location: Data = isRecord(basics.location) ? basics.location : {};

  const project = (item: Data): ProjectView => ({
    name: text(item.name),
    description: text(item.description),
    url: safeUrl(item.url),
    dates: formatRange(item.startDate, item.endDate, language),
    roles: texts(item.roles),
    highlights: texts(item.highlights),
    keywords: texts(item.keywords),
  });

  const allProjects = records(resume.projects);
  const workItems = records(resume.work);
  const workIds = new Set(
    workItems.map((item) => text(item.id)).filter(Boolean),
  );

  const work = workItems.map((item): WorkView => ({
    name: text(item.name),
    position: text(item.position),
    url: safeUrl(item.url),
    location: text(item.location),
    dates: formatRange(item.startDate, item.endDate, language),
    summary: text(item.summary),
    highlights: texts(item.highlights),
    keywords: texts(item.keywords),
    projects: allProjects
      .filter((p) => text(item.id) !== '' && text(p.workId) === text(item.id))
      .map(project),
  }));

  const skills = records(resume.skills).filter((skill) => text(skill.name));
  const grouped = skills.some((skill) => texts(skill.keywords).length > 0);

  const image = text(basics.image);
  const website = safeUrl(basics.url);
  const profiles = records(basics.profiles)
    .map((profile): Profile => {
      const url = safeUrl(profile.url);
      const username = text(profile.username);
      return {
        network: text(profile.network),
        username,
        url,
        label: username || (url ? displayUrl(url) : ''),
        icon: networkIcon(profile.network) ?? 'website',
      };
    })
    .filter((profile) => profile.label);

  const labels = LABELS[language];
  const item = (
    entry: Data,
    fields: { title: string; subtitle?: string; summary?: string },
    dates: string | null,
  ): ItemView => ({
    title: text(entry[fields.title]),
    subtitle: fields.subtitle ? text(entry[fields.subtitle]) : '',
    dates,
    summary: fields.summary ? text(entry[fields.summary]) : '',
    url: safeUrl(entry.url),
    highlights: texts(entry.highlights),
  });

  const extras: ExtraSection[] = [
    {
      key: 'volunteer',
      title: labels.volunteer,
      items: records(resume.volunteer).map((entry) =>
        item(
          entry,
          { title: 'organization', subtitle: 'position', summary: 'summary' },
          formatRange(entry.startDate, entry.endDate, language),
        ),
      ),
    },
    {
      key: 'certificates',
      title: labels.certificates,
      items: records(resume.certificates).map((entry) =>
        item(
          entry,
          { title: 'name', subtitle: 'issuer' },
          formatRange(entry.date, undefined, language, { openEnded: false }),
        ),
      ),
    },
    {
      key: 'awards',
      title: labels.awards,
      items: records(resume.awards).map((entry) =>
        item(
          entry,
          { title: 'title', subtitle: 'awarder', summary: 'summary' },
          formatRange(entry.date, undefined, language, { openEnded: false }),
        ),
      ),
    },
    {
      key: 'publications',
      title: labels.publications,
      items: records(resume.publications).map((entry) =>
        item(
          entry,
          { title: 'name', subtitle: 'publisher', summary: 'summary' },
          formatRange(entry.releaseDate, undefined, language, {
            openEnded: false,
          }),
        ),
      ),
    },
    {
      key: 'interests',
      title: labels.interests,
      items: records(resume.interests).map((entry) => ({
        ...item(entry, { title: 'name' }, null),
        summary: join(texts(entry.keywords)),
      })),
    },
  ]
    .map((section) => ({
      ...section,
      items: section.items.filter((entry) => entry.title),
    }))
    .filter((section) => section.items.length > 0);

  return {
    basics: {
      name: text(basics.name),
      label: text(basics.label),
      image: settings.showPhoto && SAFE_IMAGE.test(image) ? image : null,
      email: text(basics.email),
      phone: text(basics.phone),
      url: website,
      urlLabel: website ? displayUrl(website) : '',
      summary: text(basics.summary),
      location: join([
        text(location.city),
        text(location.region),
        text(location.countryCode),
      ]),
      profiles,
    },
    skillTags: grouped ? [] : skills.map((skill) => text(skill.name)),
    skillGroups: grouped
      ? skills.map((skill) => ({
          name: text(skill.name),
          level: text(skill.level),
          keywords: texts(skill.keywords),
        }))
      : [],
    work,
    workDuration: formatDuration(totalMonths(workItems, now), language),
    projects: allProjects
      .filter((p) => !workIds.has(text(p.workId)))
      .map(project),
    education: records(resume.education).map((entry) => ({
      institution: text(entry.institution),
      area: text(entry.area),
      studyType: text(entry.studyType),
      dates: formatRange(entry.startDate, entry.endDate, language, {
        openEnded: false,
      }),
      score: text(entry.score),
      courses: texts(entry.courses),
    })),
    languages: records(resume.languages)
      .filter((entry) => text(entry.language))
      .map((entry) =>
        text(entry.fluency)
          ? `${text(entry.language)} (${text(entry.fluency)})`
          : text(entry.language),
      ),
    extras,
    labels,
    settings,
    rootClass: `cv--tags-${settings.tagStyle}`,
  };
}
