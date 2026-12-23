import { Injectable } from '@nestjs/common';
import Handlebars from 'handlebars';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { iconSvg } from '../render/icons';
import { RESUME_LANGUAGES, type ResumeLanguage } from '../render/labels';
import type { TemplateSettings } from '../render/settings';
import type { ResumeView } from '../render/view-model';

/** Folder of the built-in templates: `src/library` (copied to `dist/library`). */
export const LIBRARY_DIR = join(__dirname, '..', 'library');

/**
 * What the templates share: `base.css`, put before the `style.css` of each, and
 * a partial for each `<name>.hbs`. A template changes one of them for itself
 * with an inline partial of the same name. The name is no template id.
 */
const SHARED_DIR = join(LIBRARY_DIR, '_shared');

/** `meta.json` of a template. */
export interface TemplateMeta {
  id: string;
  /** Place in the catalog. The first one is what a new resume starts with. */
  order: number;
  /** Settings the template offers, with its defaults. */
  settings: TemplateSettings;
}

/** `locales/<language>.json` of a template: how pickers show it. */
export interface TemplateLocale {
  name: string;
  description: string;
}

export interface LoadedTemplate {
  meta: TemplateMeta;
  /** Name and description in every language of `RESUME_LANGUAGES`. */
  locales: Record<ResumeLanguage, TemplateLocale>;
  css: string;
  render(view: ResumeView): string;
}

const ID = /^[a-z0-9-]+$/;

/** Paths and field names as the view model builds them, never data. */
const MARK_PATH = /^[a-zA-Z]+(\.[a-zA-Z]+|\[\d+\])*$/;
const MARK_FIELDS = /^[a-zA-Z]+( [a-zA-Z]+)*$/;

/**
 * The attributes that tie an element to the data it shows: ` data-edit="work[0]"`
 * and, when it shows some fields of that entry, ` data-edit-fields="startDate
 * endDate"`. Nothing without a path, so a page that is not edited has none.
 */
export function markAttributes(path: unknown, ...fields: unknown[]): string {
  if (typeof path !== 'string' || !MARK_PATH.test(path)) return '';
  const names = fields.filter(Boolean).join(' ');
  return (
    ` data-edit="${path}"` +
    (MARK_FIELDS.test(names) ? ` data-edit-fields="${names}"` : '')
  );
}

/** Helpers templates may use; nothing else is allowed in them. */
function createHandlebars(): typeof Handlebars {
  const hbs = Handlebars.create();
  hbs.registerHelper(
    'icon',
    (name: unknown) => new hbs.SafeString(iconSvg(name)),
  );
  hbs.registerHelper('eq', (a: unknown, b: unknown) => a === b);
  // The last argument is Handlebars' own options
  hbs.registerHelper(
    'mark',
    (...args: unknown[]) =>
      new hbs.SafeString(markAttributes(args[0], ...args.slice(1, -1))),
  );
  for (const file of readdirSync(SHARED_DIR)) {
    if (!file.endsWith('.hbs')) continue;
    hbs.registerPartial(
      basename(file, '.hbs'),
      readFileSync(join(SHARED_DIR, file), 'utf8'),
    );
  }
  return hbs;
}

const isText = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length > 0;

/** Reads `locales/<language>.json` for every language; all are required. */
export function loadLocales(
  dir: string,
  id: string,
): Record<ResumeLanguage, TemplateLocale> {
  const entries = RESUME_LANGUAGES.map((language) => {
    const file = join(dir, 'locales', `${language}.json`);
    if (!existsSync(file)) {
      throw new Error(`Template "${id}" has no locales/${language}.json`);
    }
    const locale = JSON.parse(readFileSync(file, 'utf8')) as Partial<
      Record<keyof TemplateLocale, unknown>
    >;
    if (!isText(locale.name) || !isText(locale.description)) {
      throw new Error(
        `locales/${language}.json of template "${id}" needs a name and a description`,
      );
    }
    return [
      language,
      { name: locale.name, description: locale.description },
    ] as const;
  });
  return Object.fromEntries(entries) as Record<ResumeLanguage, TemplateLocale>;
}

function load(dir: string, id: string, hbs: typeof Handlebars): LoadedTemplate {
  const meta = JSON.parse(
    readFileSync(join(dir, 'meta.json'), 'utf8'),
  ) as TemplateMeta;
  if (meta.id !== id) {
    throw new Error(`Template folder "${id}" holds meta of "${meta.id}"`);
  }
  const render = hbs.compile<ResumeView>(
    readFileSync(join(dir, 'template.hbs'), 'utf8'),
    {
      knownHelpers: { icon: true, eq: true, mark: true },
      knownHelpersOnly: true,
      preventIndent: true,
    },
  );
  return {
    meta,
    locales: loadLocales(dir, id),
    css: [join(SHARED_DIR, 'base.css'), join(dir, 'style.css')]
      .map((file) => readFileSync(file, 'utf8'))
      .join('\n'),
    render: (view) => render(view),
  };
}

/**
 * The built-in templates: one folder per template under `library/` with
 * `meta.json`, `template.hbs`, `style.css` and `locales/<language>.json`, and
 * what they share in `library/_shared/`. Loaded once in production;
 * read again on every call elsewhere, so template edits show up without a
 * restart.
 */
@Injectable()
export class TemplateLibrary {
  private cache: Map<string, LoadedTemplate> | null = null;

  constructor() {
    // Fail at startup, not on the first request, when a template is broken.
    this.templates();
  }

  list(): LoadedTemplate[] {
    return [...this.templates().values()];
  }

  get(id: string): LoadedTemplate | undefined {
    return this.templates().get(id);
  }

  private templates(): Map<string, LoadedTemplate> {
    if (this.cache) return this.cache;
    const hbs = createHandlebars();
    const templates = new Map(
      readdirSync(LIBRARY_DIR)
        .filter(
          (id) => ID.test(id) && existsSync(join(LIBRARY_DIR, id, 'meta.json')),
        )
        .map((id) => load(join(LIBRARY_DIR, id), id, hbs))
        .sort((a, b) => a.meta.order - b.meta.order)
        .map((template) => [template.meta.id, template]),
    );
    if (process.env.NODE_ENV === 'production') this.cache = templates;
    return templates;
  }
}
