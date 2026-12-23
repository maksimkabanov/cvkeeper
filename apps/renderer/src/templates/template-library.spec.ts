import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { RESUME_LANGUAGES } from '../render/labels';
import {
  loadLocales,
  markAttributes,
  TemplateLibrary,
} from './template-library';

describe('markAttributes', () => {
  it('names the path and the fields an element shows', () => {
    expect(markAttributes('work[2].highlights[0]')).toBe(
      ' data-edit="work[2].highlights[0]"',
    );
    expect(markAttributes('awards[1]', 'title', '', 'awarder')).toBe(
      ' data-edit="awards[1]" data-edit-fields="title awarder"',
    );
  });

  it('gives nothing without a path or for text that is not one', () => {
    expect(markAttributes('')).toBe('');
    expect(markAttributes(undefined, 'name')).toBe('');
    expect(markAttributes('x" onclick="alert(1)')).toBe('');
    expect(markAttributes('work[0]', 'a" b')).toBe(' data-edit="work[0]"');
  });
});

describe('loadLocales', () => {
  let dir: string;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'template-'));
    mkdirSync(join(dir, 'locales'));
  });

  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  const write = (language: string, locale: object) =>
    writeFileSync(
      join(dir, 'locales', `${language}.json`),
      JSON.stringify(locale),
    );

  it('reads name and description of every language', () => {
    for (const language of RESUME_LANGUAGES) {
      write(language, { name: `Name ${language}`, description: 'Text' });
    }
    expect(loadLocales(dir, 'demo')).toEqual({
      en: { name: 'Name en', description: 'Text' },
      es: { name: 'Name es', description: 'Text' },
      fr: { name: 'Name fr', description: 'Text' },
      pt: { name: 'Name pt', description: 'Text' },
      ru: { name: 'Name ru', description: 'Text' },
    });
  });

  it('fails when a language is missing', () => {
    write('en', { name: 'Demo', description: 'Text' });
    expect(() => loadLocales(dir, 'demo')).toThrow(
      'Template "demo" has no locales/es.json',
    );
  });

  it('fails when a name or description is blank', () => {
    for (const language of RESUME_LANGUAGES) {
      write(language, { name: 'Demo', description: ' ' });
    }
    expect(() => loadLocales(dir, 'demo')).toThrow(
      'needs a name and a description',
    );
  });
});

describe('TemplateLibrary', () => {
  it('has every built-in template in every language', () => {
    for (const template of new TemplateLibrary().list()) {
      expect(Object.keys(template.locales).sort()).toEqual(
        [...RESUME_LANGUAGES].sort(),
      );
    }
  });

  it('paints the text in reading order', () => {
    // Positioned and half-transparent elements are painted after the rest, and
    // the text of a PDF has the order of painting: a parser would read the
    // titles after everything else.
    for (const template of new TemplateLibrary().list()) {
      const css = template.css.replace(/\/\*[\s\S]*?\*\//g, '');
      expect(css).not.toMatch(
        /(^|[\s;{])(position|opacity|transform|z-index)\s*:/,
      );
    }
  });
});
