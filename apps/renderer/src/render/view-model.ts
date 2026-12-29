import {
  formatDuration,
  formatPeriodLength,
  formatRange,
  totalMonths,
} from './dates';
import { networkIcon } from './icons';
import { LABELS, type Labels } from './labels';
import type { BrandDto, SkillLevelDto } from './dto/render-request.dto';
import {
  type RenderSettings,
  type ResumeSection,
  SKILL_LEVEL_MAX,
} from './settings';

/*
 * What templates see. The renderer gets resume data straight from the
 * client, unvalidated, so this module reads it defensively: anything that is
 * not of the expected type is left out instead of failing the render. Every
 * string still goes through Handlebars escaping; links and images are also
 * limited to safe schemes here.
 */

/**
 * Where a value sits in the resume data, e.g. `work[2].highlights[0]`, for the
 * `mark` helper. Empty unless the page is rendered for editing. Indexes are
 * those of the data as it was sent, counting the entries left out here.
 */
export type DataPath = string;

/** One text of a list: a highlight, a tag, a language. */
export interface TextItem {
  text: string;
  path: DataPath;
  /** Of a skill whose level is shown as dots; as a word it is in the text. */
  level?: {
    /** For screen readers. */
    name: string;
    /** `●●●○○`. */
    dots: string;
  };
}

export interface Profile {
  path: DataPath;
  network: string;
  username: string;
  url: string | null;
  /**
   * Text to show: the link without its scheme, else `Network: username`, so
   * that a resume parser can tell the networks apart without the icon.
   */
  label: string;
  /** Icon name for the `icon` helper. */
  icon: string;
}

export interface ProjectView {
  path: DataPath;
  name: string;
  description: string;
  url: string | null;
  /** The link without its scheme, to show as text. */
  urlLabel: string;
  dates: string | null;
  roles: string[];
  /** Organization the project was done for (`entity`). */
  entity: string;
  /** Kind of project, e.g. `application` (`type`). */
  type: string;
  /** Roles, entity and type in one line, e.g. `Maintainer · Acme · library`. */
  details: string;
  highlights: TextItem[];
  keywords: TextItem[];
}

export interface WorkView {
  path: DataPath;
  name: string;
  position: string;
  url: string | null;
  urlLabel: string;
  location: string;
  /** What the company does (`description`). */
  description: string;
  dates: string | null;
  summary: string;
  highlights: TextItem[];
  /** Technologies used at this place of work (`work[].keywords`). */
  keywords: TextItem[];
  /** Projects linked to this entry by `projects[].workId`. */
  projects: ProjectView[];
}

export interface EducationView {
  path: DataPath;
  institution: string;
  url: string | null;
  urlLabel: string;
  area: string;
  studyType: string;
  dates: string | null;
  score: string;
  courses: TextItem[];
}

/** One entry of a generic section (certificates, awards, ...). */
interface ItemView {
  path: DataPath;
  /** The fields of the data the texts below come from; empty when none. */
  fields: { title: string; subtitle: string; dates: string; summary: string };
  title: string;
  subtitle: string;
  dates: string | null;
  summary: string;
  url: string | null;
  urlLabel: string;
  highlights: TextItem[];
}

interface ExtraSection {
  path: DataPath;
  key: ResumeSection;
  title: string;
  items: ItemView[];
}

/** A section of the page: the partial of `sections.hbs` that shows it. */
export interface SectionView {
  partial: string;
  /** What `section-extra` shows. */
  extra?: ExtraSection;
}

/** The company that sends the resume. */
export interface BrandView {
  name: string;
  /** A `data:` URL. */
  logo: string | null;
  url: string | null;
  urlLabel: string;
  email: string;
  phone: string;
  phoneUrl: string | null;
}

export interface ResumeView {
  brand: BrandView | null;
  /** Paths of the sections every template has a place for. */
  paths: Record<
    | 'basics'
    | 'location'
    | 'skills'
    | 'work'
    | 'projects'
    | 'education'
    | 'languages',
    DataPath
  >;
  basics: {
    name: string;
    label: string;
    /** Only when the photo is shown and is an http(s) URL or PNG/JPEG data URL. */
    image: string | null;
    email: string;
    phone: string;
    /** `tel:` link of the phone, digits and a leading `+` only. */
    phoneUrl: string | null;
    url: string | null;
    /** The website without its scheme, to show as text. */
    urlLabel: string;
    summary: string;
    /** City, region and country name; the street address is left out. */
    location: string;
    profiles: Profile[];
  };
  /**
   * One list of tags: skill names, with their level when it is shown,
   * `React (Expert)`, when no skill has keywords, or the keywords of the
   * only skill when no level of it is shown.
   */
  skillTags: TextItem[];
  /**
   * Skills, when some have keywords and there are several or the level of
   * the only one is shown: shown as `Name (level): keyword, keyword`, some without
   * keywords.
   */
  skillGroups: {
    path: DataPath;
    name: string;
    /** Of one without keywords, which is a skill itself. */
    level?: TextItem['level'];
    keywords: TextItem[];
  }[];
  work: WorkView[];
  /** Total work experience, e.g. `15 years 1 month`. */
  workDuration: string | null;
  /** The user's own projects: those not linked to a work entry. */
  projects: ProjectView[];
  education: EducationView[];
  /** `English (Upper-Intermediate)` and so on. */
  languages: TextItem[];
  /** The sections in the order of the page; one without data shows nothing. */
  sections: SectionView[];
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

/** An object of a list in the data, with its path. */
interface Entry {
  data: Data;
  path: DataPath;
}

/** `path` of the item at `index`; stays empty when nothing is marked. */
const itemPath = (path: DataPath, index: number): DataPath =>
  path && `${path}[${index}]`;

const fieldPath = (path: DataPath, field: string): DataPath =>
  path && `${path}.${field}`;

const records = (value: unknown, path: DataPath): Entry[] =>
  Array.isArray(value)
    ? value.flatMap((data: unknown, index) =>
        isRecord(data) ? [{ data, path: itemPath(path, index) }] : [],
      )
    : [];

const texts = (value: unknown): string[] =>
  Array.isArray(value) ? value.map(text).filter(Boolean) : [];

/** The texts of the list `field` of an entry, with their paths. */
const textItems = ({ data, path }: Entry, field: string): TextItem[] => {
  const value = data[field];
  if (!Array.isArray(value)) return [];
  const list = fieldPath(path, field);
  return value.flatMap((item: unknown, index) => {
    const shown = text(item);
    return shown ? [{ text: shown, path: itemPath(list, index) }] : [];
  });
};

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

/** A safe link and its text without the scheme; empty when unsafe. */
const link = (value: unknown) => {
  const url = safeUrl(value);
  return { url, urlLabel: url ? displayUrl(url) : '' };
};

/** `+34 600-000` → `tel:+34600000`; `null` without digits. */
export function phoneUrl(value: unknown): string | null {
  const phone = text(value);
  if (!/\d/.test(phone)) return null;
  const digits = phone.replace(/\D/g, '');
  return `tel:${phone.startsWith('+') ? '+' : ''}${digits}`;
}

/** `ES` → `Spain` / `España` / `Испания`; an unknown code stays as it is. */
export function countryName(value: unknown, language: string): string {
  const code = text(value).toUpperCase();
  if (!/^[A-Z]{2}$/.test(code)) return code;
  try {
    return (
      new Intl.DisplayNames([language], { type: 'region' }).of(code) ?? code
    );
  } catch {
    return code;
  }
}

const withNote = (name: string, note: string) =>
  note ? `${name} (${note})` : name;

/** The website is typed by people, often without its scheme. */
export function buildBrand(brand: BrandDto): BrandView {
  const website = text(brand.website);
  return {
    name: text(brand.name),
    logo: brand.logo ?? null,
    ...link(
      website && !/^[a-z][a-z\d+.-]*:/i.test(website)
        ? `https://${website}`
        : website,
    ),
    email: text(brand.email),
    phone: text(brand.phone),
    phoneUrl: phoneUrl(brand.phone),
  };
}

/** `editable` fills the paths, for a page whose elements are to be edited. */
export function buildView(
  data: unknown,
  settings: RenderSettings,
  now: Date = new Date(),
  editable = false,
  skillLevels: readonly SkillLevelDto[] = [],
): ResumeView {
  const root = (path: string): DataPath => (editable ? path : '');
  const resume: Data = isRecord(data) ? data : {};
  const language = settings.language;
  const basics: Data = isRecord(resume.basics) ? resume.basics : {};
  const location: Data = isRecord(basics.location) ? basics.location : {};

  /** Dates of a job or a separate project, with their length when it is asked for. */
  const period = ({ startDate, endDate }: Data): string | null => {
    const dates = formatRange(startDate, endDate, language);
    const length =
      settings.showDuration &&
      formatPeriodLength(startDate, endDate, language, now);
    if (!dates || !length) return dates;
    // In a narrow column the length takes the next line whole.
    return `${dates} · ${length.replaceAll(' ', '\u00a0')}`;
  };

  /**
   * A project; `employer` is the name of the work entry it is nested in,
   * whose repetition as the project's entity is left out.
   */
  const project = (entry: Entry, employer = ''): ProjectView => {
    const { data: item, path } = entry;
    const roles = texts(item.roles);
    const entity = text(item.entity) === employer ? '' : text(item.entity);
    const type = text(item.type);
    return {
      path,
      name: text(item.name),
      description: text(item.description),
      ...link(item.url),
      dates: period(item),
      roles,
      entity,
      type,
      details: join([join(roles), entity, type], ' · '),
      highlights: textItems(entry, 'highlights'),
      keywords: textItems(entry, 'keywords'),
    };
  };

  const allProjects = records(resume.projects, root('projects'));
  const workItems = records(resume.work, root('work'));
  const workIds = new Set(
    workItems.map(({ data: item }) => text(item.id)).filter(Boolean),
  );

  // Each project is shown once, however many jobs of unchecked data have the
  // same id: the page must not grow faster than the data
  const projectsOf = new Map<string, Entry[]>();
  for (const entry of allProjects) {
    const id = text(entry.data.workId);
    if (!workIds.has(id)) continue;
    const linked = projectsOf.get(id);
    if (linked) linked.push(entry);
    else projectsOf.set(id, [entry]);
  }
  const takeProjects = (id: string): Entry[] => {
    const linked = projectsOf.get(id) ?? [];
    projectsOf.delete(id);
    return linked;
  };

  const work = workItems.map((entry): WorkView => {
    const { data: item, path } = entry;
    return {
      path,
      name: text(item.name),
      position: text(item.position),
      ...link(item.url),
      location: text(item.location),
      description: text(item.description),
      dates: period(item),
      summary: text(item.summary),
      highlights: textItems(entry, 'highlights'),
      keywords: textItems(entry, 'keywords'),
      projects: takeProjects(text(item.id)).map((p) =>
        project(p, text(item.name)),
      ),
    };
  });

  const skills = records(resume.skills, root('skills')).filter(
    ({ data: skill }) => text(skill.name),
  );
  const grouped = skills.some(
    ({ data: skill }) => texts(skill.keywords).length > 0,
  );
  const level = (skill: Data) =>
    settings.showSkillLevel ? text(skill.level) : '';
  const skillName = (skill: Data) => withNote(text(skill.name), level(skill));
  /** A skill with its level of the list of the person, or `own`, that of the data. */
  const leveled = (item: TextItem, own = ''): TextItem => {
    const plain = item.text.toLowerCase().replace(/[\s._-]+/g, '');
    const known = settings.skillLevelStyle
      ? skillLevels.find(({ names }) => names.includes(plain))
      : undefined;
    if (!known) return { ...item, text: withNote(item.text, own) };
    const name = LABELS[language].skillLevels[known.level - 1] ?? '';
    if (settings.skillLevelStyle === 'words') {
      return { ...item, text: withNote(item.text, name) };
    }
    const dots = '●'.repeat(known.level).padEnd(SKILL_LEVEL_MAX, '○');
    return { ...item, level: { name, dots } };
  };
  const skillKeywords = (skill: Entry) =>
    textItems(skill, 'keywords').map((item) => leveled(item));
  const onlySkill =
    skills.length === 1 && skills[0] && !level(skills[0].data)
      ? skills[0]
      : undefined;

  const image = text(basics.image);
  const website = link(basics.url);
  const profiles = records(basics.profiles, root('basics.profiles'))
    .map(({ data: profile, path }): Profile => {
      const url = safeUrl(profile.url);
      const network = text(profile.network);
      const username = text(profile.username);
      return {
        path,
        network,
        username,
        url,
        label: url
          ? displayUrl(url)
          : username && join([network, username], ': '),
        icon: networkIcon(profile.network) ?? 'website',
      };
    })
    .filter((profile) => profile.label);

  const labels = LABELS[language];
  const item = (
    entry: Entry,
    fields: {
      title: string;
      subtitle?: string;
      dates?: string;
      summary?: string;
    },
    dates: string | null,
  ): ItemView => ({
    path: entry.path,
    fields: { subtitle: '', dates: '', summary: '', ...fields },
    title: text(entry.data[fields.title]),
    subtitle: fields.subtitle ? text(entry.data[fields.subtitle]) : '',
    dates,
    summary: fields.summary ? text(entry.data[fields.summary]) : '',
    ...link(entry.data.url),
    highlights: textItems(entry, 'highlights'),
  });

  const extraSections: Omit<ExtraSection, 'path'>[] = [
    {
      key: 'volunteer',
      title: labels.volunteer,
      items: records(resume.volunteer, root('volunteer')).map((entry) =>
        item(
          entry,
          {
            title: 'organization',
            subtitle: 'position',
            dates: 'startDate endDate',
            summary: 'summary',
          },
          formatRange(entry.data.startDate, entry.data.endDate, language),
        ),
      ),
    },
    {
      key: 'certificates',
      title: labels.certificates,
      items: records(resume.certificates, root('certificates')).map((entry) =>
        item(
          entry,
          { title: 'name', subtitle: 'issuer', dates: 'date' },
          formatRange(entry.data.date, undefined, language, {
            openEnded: false,
          }),
        ),
      ),
    },
    {
      key: 'awards',
      title: labels.awards,
      items: records(resume.awards, root('awards')).map((entry) =>
        item(
          entry,
          {
            title: 'title',
            subtitle: 'awarder',
            dates: 'date',
            summary: 'summary',
          },
          formatRange(entry.data.date, undefined, language, {
            openEnded: false,
          }),
        ),
      ),
    },
    {
      key: 'publications',
      title: labels.publications,
      items: records(resume.publications, root('publications')).map((entry) =>
        item(
          entry,
          {
            title: 'name',
            subtitle: 'publisher',
            dates: 'releaseDate',
            summary: 'summary',
          },
          formatRange(entry.data.releaseDate, undefined, language, {
            openEnded: false,
          }),
        ),
      ),
    },
    {
      key: 'interests',
      title: labels.interests,
      items: records(resume.interests, root('interests')).map((entry) => ({
        ...item(entry, { title: 'name', summary: 'keywords' }, null),
        summary: join(texts(entry.data.keywords)),
      })),
    },
    {
      key: 'references',
      title: labels.references,
      items: records(resume.references, root('references')).map((entry) =>
        item(entry, { title: 'name', summary: 'reference' }, null),
      ),
    },
  ];
  const extras: ExtraSection[] = extraSections.map((section) => ({
    ...section,
    path: root(section.key),
    items: section.items.filter((entry) => entry.title),
  }));

  return {
    brand: null,
    paths: {
      basics: root('basics'),
      location: root('basics.location'),
      skills: root('skills'),
      work: root('work'),
      projects: root('projects'),
      education: root('education'),
      languages: root('languages'),
    },
    basics: {
      name: text(basics.name),
      label: text(basics.label),
      image: settings.showPhoto && SAFE_IMAGE.test(image) ? image : null,
      email: text(basics.email),
      phone: text(basics.phone),
      phoneUrl: phoneUrl(basics.phone),
      ...website,
      summary: text(basics.summary),
      location: join([
        text(location.city),
        text(location.region),
        countryName(location.countryCode, language),
      ]),
      profiles,
    },
    skillTags: !grouped
      ? skills.map(({ data, path }) =>
          leveled({ text: text(data.name), path }, level(data)),
        )
      : onlySkill
        ? skillKeywords(onlySkill)
        : [],
    skillGroups:
      grouped && !onlySkill
        ? skills.map((skill) => {
            const { data, path } = skill;
            const keywords = skillKeywords(skill);
            if (keywords.length > 0) {
              return { path, name: skillName(data), keywords };
            }
            const { text: name, level: dots } = leveled(
              { text: text(data.name), path },
              level(data),
            );
            return { path, name, ...(dots && { level: dots }), keywords };
          })
        : [],
    work,
    workDuration: formatDuration(
      totalMonths(
        workItems.map(({ data: item }) => item),
        now,
      ),
      language,
    ),
    projects: allProjects
      .filter(({ data: p }) => !workIds.has(text(p.workId)))
      .map((p) => project(p)),
    education: records(resume.education, root('education')).map((record) => {
      const { data: entry, path } = record;
      return {
        path,
        institution: text(entry.institution),
        ...link(entry.url),
        area: text(entry.area),
        studyType: text(entry.studyType),
        dates: formatRange(entry.startDate, entry.endDate, language, {
          openEnded: false,
        }),
        score: text(entry.score),
        courses: textItems(record, 'courses'),
      };
    }),
    languages: records(resume.languages, root('languages'))
      .filter(({ data: entry }) => text(entry.language))
      .map(({ data: entry, path }) => ({
        text: withNote(text(entry.language), text(entry.fluency)),
        path,
      })),
    sections: settings.sectionOrder.map((section) => {
      const extra = extras.find(({ key }) => key === section);
      return extra
        ? { partial: 'section-extra', extra }
        : { partial: `section-${section}` };
    }),
    labels,
    settings,
    rootClass: `cv--tags-${settings.tagStyle}`,
  };
}
