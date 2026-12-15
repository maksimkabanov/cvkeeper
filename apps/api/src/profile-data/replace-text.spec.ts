import 'reflect-metadata';
import { getMetadataStorage } from 'class-validator';
import * as dtos from './dto/json-resume.dto';
import {
  findPattern,
  ReplaceOptions,
  replaceText,
  segmentsOf,
} from './replace-text';

const options = (overrides: Partial<ReplaceOptions> = {}): ReplaceOptions => ({
  find: 'Microfrontends',
  replacement: 'Micro-Frontends',
  matchCase: false,
  wholeWords: true,
  ...overrides,
});

/** A text after the replacement. */
const inText = (text: string, overrides: Partial<ReplaceOptions>) =>
  (
    replaceText({ basics: { summary: text } }, options(overrides)).content as {
      basics: { summary?: string };
    }
  ).basics.summary;

const tags = (keywords: string[], overrides: Partial<ReplaceOptions> = {}) => {
  const result = replaceText({ skills: [{ keywords }] }, options(overrides));
  return {
    keywords: (result.content as { skills: { keywords: string[] }[] }).skills[0]
      .keywords,
    removals: result.changes.map(({ removal }) => removal),
  };
};

describe('replaceText', () => {
  it('replaces every match and leaves the original alone', () => {
    const content = {
      basics: { summary: 'microfrontends and Microfrontends.' },
      work: [
        { name: 'Acme', highlights: ['Built X', 'Moved to Microfrontends'] },
      ],
    };
    const before = structuredClone(content);

    const result = replaceText(content, options());

    expect(content).toEqual(before);
    expect(result.content).toEqual({
      basics: { summary: 'Micro-Frontends and Micro-Frontends.' },
      work: [
        { name: 'Acme', highlights: ['Built X', 'Moved to Micro-Frontends'] },
      ],
    });
    expect(result.changes).toEqual([
      {
        path: 'basics.summary',
        entry: null,
        segments: [
          { text: 'microfrontends', match: true },
          { text: ' and ', match: false },
          { text: 'Microfrontends', match: true },
          { text: '.', match: false },
        ],
        removal: null,
      },
      {
        path: 'work.0.highlights.1',
        entry: 'Acme',
        segments: [
          { text: 'Moved to ', match: false },
          { text: 'Microfrontends', match: true },
        ],
        removal: null,
      },
    ]);
  });

  it('matches whole words only, in any script, unless told otherwise', () => {
    const java = { find: 'Java', replacement: 'Kotlin' };
    expect(inText('Java, JavaScript', java)).toBe('Kotlin, JavaScript');
    expect(inText('JavaScript', { ...java, wholeWords: false })).toBe(
      'KotlinScript',
    );
    expect(
      inText('Код, кодер', { find: 'код', replacement: 'Программа' }),
    ).toBe('Программа, кодер');
  });

  it('finds words that start or end with a sign', () => {
    expect(inText('C++, .NET', { find: 'C++', replacement: 'Rust' })).toBe(
      'Rust, .NET',
    );
    expect(
      inText('ASP.NET .NET', { find: '.NET', replacement: 'dotnet' }),
    ).toBe('ASPdotnet dotnet');
  });

  it('tells case apart when asked', () => {
    expect(
      inText('go Go', { find: 'Go', replacement: 'Golang', matchCase: true }),
    ).toBe('go Golang');
  });

  it('takes both texts literally', () => {
    expect(inText('a.c abc', { find: 'a.c', replacement: '$&$1' })).toBe(
      '$&$1 abc',
    );
  });

  it('does not report a value that stays the same', () => {
    expect(
      replaceText(
        { basics: { label: 'React' } },
        options({ find: 'react', replacement: 'React' }),
      ).changes,
    ).toEqual([]);
  });

  it('removes a tag its list already holds, wherever it is', () => {
    expect(tags(['Microfrontends', 'React', 'Micro-Frontends'])).toEqual({
      keywords: ['React', 'Micro-Frontends'],
      removals: ['duplicate'],
    });
    expect(tags(['Microfrontends', 'microfrontends'])).toEqual({
      keywords: ['Micro-Frontends'],
      removals: [null, 'duplicate'],
    });
  });

  it('keeps equal highlights', () => {
    const { content } = replaceText(
      { work: [{ highlights: ['Used A', 'Used B'] }] },
      options({ find: 'A', replacement: 'B' }),
    );
    expect(content).toEqual({ work: [{ highlights: ['Used B', 'Used B'] }] });
  });

  it('removes a value nothing is left of', () => {
    const result = replaceText(
      { basics: { label: 'Draft' }, skills: [{ keywords: ['Draft', 'Go'] }] },
      options({ find: 'Draft', replacement: '' }),
    );
    expect(result.content).toEqual({
      basics: {},
      skills: [{ keywords: ['Go'] }],
    });
    expect(result.changes.map(({ removal }) => removal)).toEqual([
      'empty',
      'empty',
    ]);
  });

  it('changes only the chosen values, by their original paths', () => {
    const { content, changes } = replaceText(
      { skills: [{ keywords: ['A', 'a', 'A'] }] },
      options({ find: 'A', replacement: 'B' }),
      new Set(['skills.0.keywords.0', 'skills.0.keywords.2']),
    );
    expect(content).toEqual({ skills: [{ keywords: ['B', 'a'] }] });
    expect(changes.map(({ path }) => path)).toEqual([
      'skills.0.keywords.0',
      'skills.0.keywords.2',
    ]);
  });

  it('renames a company in its projects too, without reporting them', () => {
    const { content, changes } = replaceText(
      {
        work: [{ id: 'w1', name: 'Acme' }],
        projects: [
          { name: 'One', workId: 'w1', entity: 'Acme' },
          { name: 'Two', entity: 'Acme' },
        ],
      },
      options({ find: 'Acme', replacement: 'Acme Inc' }),
      new Set(['work.0.name']),
    );
    expect(content).toEqual({
      work: [{ id: 'w1', name: 'Acme Inc' }],
      projects: [
        { name: 'One', workId: 'w1', entity: 'Acme Inc' },
        { name: 'Two', entity: 'Acme' },
      ],
    });
    expect(changes.map(({ path }) => path)).toEqual(['work.0.name']);
  });

  it('searches every field of the document but these', () => {
    const storage = getMetadataStorage();
    const fields = new Set(
      Object.entries(dtos)
        .filter(([name]) => /^JsonResume.+Dto$/.test(name))
        .filter(([name]) => name !== 'JsonResumeMetaDto')
        .flatMap(([, dto]) =>
          storage
            .getTargetValidationMetadatas(
              dto as new () => object,
              '',
              false,
              false,
            )
            .map(({ propertyName }) => propertyName),
        ),
    );
    const isSearched = (field: string) =>
      ['needle', ['needle']].some(
        (value) =>
          replaceText(
            { [field]: value },
            options({ find: 'needle', replacement: 'x' }),
          ).changes.length > 0,
      );
    // A field missing from this list and from the search is a forgotten one.
    expect([...fields].filter((field) => !isSearched(field)).sort()).toEqual(
      [
        'countryCode',
        'date',
        'email',
        'endDate',
        'id',
        'image',
        'phone',
        'postalCode',
        'profiles',
        'releaseDate',
        'startDate',
        'url',
        'username',
        'workId',
      ].sort(),
    );
  });

  it('leaves meta alone and takes any document', () => {
    const content = { meta: { version: 'v1' }, work: [null, 'x'] };
    expect(
      replaceText(content, options({ find: 'v1', replacement: 'v2' })),
    ).toEqual({ content, changes: [] });
    expect(replaceText(null, options()).changes).toEqual([]);
  });
});

describe('segmentsOf', () => {
  it('joins back to the text', () => {
    const text = 'x Microfrontends y';
    const segments = segmentsOf(text, findPattern(options()));
    expect(segments.map((segment) => segment.text).join('')).toBe(text);
    expect(segments.filter(({ match }) => match)).toHaveLength(1);
  });
});
