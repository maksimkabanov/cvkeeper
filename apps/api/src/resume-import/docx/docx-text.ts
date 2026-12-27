import path from 'node:path';
import { readPart, TEXT_MAX_LENGTH } from './docx-part';
import { readStyles } from './docx-styles';
import { TooLongError } from './too-long';
import { readXml } from './xml';
import { ZipFile } from './zip-file';

type Relation = { type: string; target: string; external: boolean };

/** What another file of the archive is to `part` ("" for the archive itself), by id. */
function relationsOf(zip: ZipFile, part: string): Map<string, Relation> {
  const folder = path.posix.dirname(part);
  const xml = zip.read(
    path.posix.join(folder, '_rels', `${path.posix.basename(part)}.rels`),
  );
  const relations = new Map<string, Relation>();
  if (xml === undefined) return relations;
  readXml(xml, {
    open: (name, { Id, Type = '', Target = '', TargetMode }) => {
      if (name !== 'Relationship') return;
      const external = TargetMode === 'External';
      relations.set(Id, {
        type: Type.slice(Type.lastIndexOf('/') + 1),
        target: external
          ? Target
          : path.posix.resolve('/', folder, Target).slice(1),
        external,
      });
    },
  });
  return relations;
}

/**
 * Whether the archive is a document of Word, by what it says about itself. An
 * archive that cannot be opened is none.
 */
export function isDocx(file: Buffer): boolean {
  try {
    return documentOf(new ZipFile(file)) !== undefined;
  } catch {
    return false;
  }
}

/** The name of the main part, when it is of Word and not of Excel or others. */
function documentOf(zip: ZipFile): string | undefined {
  const main = [...relationsOf(zip, '').values()].find(
    ({ type }) => type === 'officeDocument',
  );
  return main?.target.startsWith('word/') ? main.target : undefined;
}

/**
 * The text of a DOCX file for the model, which does not take the file itself:
 * headers first, then the document, then footers and notes. Of comments,
 * pictures and embedded files nothing is read. Links are only written out,
 * never opened. Throws when the file is damaged, and `TooLongError` when
 * there is too much in it.
 */
export function docxText(file: Buffer): string {
  const zip = new ZipFile(file);
  const main = documentOf(zip);
  const xml = main && zip.read(main);
  if (!main || !xml) throw new Error('No document in the archive');

  const relations = [...relationsOf(zip, main).values()];
  const targets = (type: string) => [
    ...new Set(
      relations.filter((one) => one.type === type).map(({ target }) => target),
    ),
  ];
  const [styles] = targets('styles');
  const styleOf = readStyles((styles && zip.read(styles)) || '<styles/>');

  const textOf = (part: string, content = zip.read(part)): string => {
    if (!content) return '';
    const links = relationsOf(zip, part);
    return readPart(content, styleOf, (id) => {
      const link = links.get(id);
      return link?.external ? link.target : undefined;
    });
  };
  const texts = [
    ...targets('header').map((part) => textOf(part)),
    textOf(main, xml),
    ...['footer', 'footnotes', 'endnotes']
      .flatMap(targets)
      .map((part) => textOf(part)),
  ].filter((text) => text !== '');
  // Pages may have headers of their own that say the same
  const text = [...new Set(texts)]
    .join('\n\n')
    .replace(/\n(?:[ \t]*\n){2,}/g, '\n\n');
  if (text.length > TEXT_MAX_LENGTH) throw new TooLongError();
  return text;
}
