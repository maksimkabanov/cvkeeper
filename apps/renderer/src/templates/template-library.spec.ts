import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { RESUME_LANGUAGES } from '../render/labels';
import { loadLocales, TemplateLibrary } from './template-library';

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
});
