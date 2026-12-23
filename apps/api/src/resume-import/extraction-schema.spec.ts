import { JsonResumeDto } from '../profile-data/dto/json-resume.dto';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import {
  EXTRACTION_PARTS,
  withoutBlanks,
  withValidLinks,
} from './extraction-schema';

type Schema = {
  type: string;
  properties?: Record<string, Schema>;
  items?: Schema;
};

/** A document with every field of the schema, each text set by its name. */
function sample(schema: Schema, name = ''): unknown {
  if (schema.type === 'object') {
    return Object.fromEntries(
      Object.entries(schema.properties!).map(([key, value]) => [
        key,
        sample(value, key),
      ]),
    );
  }
  if (schema.type === 'array') return [sample(schema.items!)];
  if (/date$/i.test(name)) return '2024-05';
  if (name === 'url') return 'https://example.com';
  if (name === 'email') return 'jane@example.com';
  if (name === 'countryCode') return 'ES';
  return 'w1';
}

describe('EXTRACTION_PARTS', () => {
  it('has only fields that a profile accepts', () => {
    const sections = EXTRACTION_PARTS.map(({ schema }) =>
      sample((schema as Schema).properties!.resume),
    );
    const document = plainToInstance(
      JsonResumeDto,
      Object.assign({}, ...sections),
    );

    expect(
      validateSync(document, { whitelist: true, forbidNonWhitelisted: true }),
    ).toEqual([]);
  });
});

describe('withoutBlanks', () => {
  it('removes what is empty at any depth', () => {
    expect(
      withoutBlanks({
        a: '',
        b: [' ', { c: [] }],
        d: { e: ' x\0 ', f: {}, g: '\ud83d' },
      }),
    ).toEqual({ d: { e: 'x' } });
    expect(withoutBlanks({ a: [{ b: '' }] })).toBeUndefined();
  });
});

describe('withValidLinks', () => {
  it('keeps only links to existing jobs and drops entries that are links alone', () => {
    expect(
      withValidLinks({
        work: [{ id: 'w1', name: 'Acme' }, { id: 'w2' }],
        projects: [
          { name: 'A', workId: 'w1' },
          { name: 'B', workId: 'w2' },
          { workId: 'w1' },
        ],
      }),
    ).toEqual({
      work: [{ id: 'w1', name: 'Acme' }],
      projects: [{ name: 'A', workId: 'w1' }, { name: 'B' }],
    });
  });
});
