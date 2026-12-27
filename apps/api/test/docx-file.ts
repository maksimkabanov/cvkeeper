import { strToU8, zipSync } from 'fflate';

const R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';

const relationships = (list: [id: string, type: string, target: string][]) =>
  `<Relationships>${list
    .map(
      ([id, type, target]) =>
        `<Relationship Id="${id}" Type="${R}/${type}" Target="${target}"${
          type === 'hyperlink' ? ' TargetMode="External"' : ''
        }/>`,
    )
    .join('')}</Relationships>`;

const root = (name: string, body: string) =>
  `<?xml version="1.0"?><w:${name} xmlns:w="w" xmlns:r="r" xmlns:mc="mc">${body}</w:${name}>`;

/** For tests: a DOCX file with this body, and other files of the archive. */
export function docxOf(
  body: string,
  {
    main = 'word/document.xml',
    parts = {},
    links = {},
    files = {},
  }: {
    main?: string;
    /** By their type: "styles", "header", "footer". */
    parts?: Record<string, string>;
    links?: Record<string, string>;
    files?: Record<string, string>;
  } = {},
) {
  const entries: Record<string, string> = {
    '_rels/.rels': relationships([['r', 'officeDocument', main]]),
    'word/_rels/document.xml.rels': relationships([
      ...Object.keys(parts).map((type): [string, string, string] => [
        type,
        type,
        `${type}1.xml`,
      ]),
      ...Object.entries(links).map(([id, url]): [string, string, string] => [
        id,
        'hyperlink',
        url,
      ]),
    ]),
    [main]: root('document', `<w:body>${body}</w:body>`),
    ...Object.fromEntries(
      Object.entries(parts).map(([type, xml]) => [
        `word/${type}1.xml`,
        root(type, xml),
      ]),
    ),
    ...files,
  };
  return Buffer.from(
    zipSync(
      Object.fromEntries(
        Object.entries(entries).map(([name, text]) => [name, strToU8(text)]),
      ),
    ),
  );
}

/** A paragraph of one text, with its properties. */
export const p = (text: string, properties = '') =>
  `<w:p><w:pPr>${properties}</w:pPr><w:r><w:t>${text}</w:t></w:r></w:p>`;
