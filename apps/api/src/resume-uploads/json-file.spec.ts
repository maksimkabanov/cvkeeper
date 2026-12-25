import { documentOf } from './json-file';

const DOCUMENT = { basics: { name: 'Ada' } };

describe('documentOf', () => {
  it.each([
    ['a document', JSON.stringify(DOCUMENT)],
    ['one with a byte order mark', `\uFEFF${JSON.stringify(DOCUMENT)}`],
    ['one with what Postgres refuses', '{"basics":{"name":"A\\u0000da"}}'],
  ])('reads %s', (_name, text) => {
    expect(documentOf(Buffer.from(text))).toEqual(DOCUMENT);
  });

  it.each([
    ['another format', 'PK\u0003\u0004'],
    ['a list', '[]'],
    ['nothing', 'null'],
    ['endless nesting', `{"a":${'['.repeat(400_000)}${']'.repeat(400_000)}}`],
  ])('finds none in %s', (_name, text) => {
    expect(documentOf(Buffer.from(text))).toBeUndefined();
  });
});
