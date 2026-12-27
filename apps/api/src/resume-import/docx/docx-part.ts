import {
  headingOf,
  isListId,
  type ParagraphLook,
  type readStyles,
} from './docx-styles';
import { TooLongError } from './too-long';
import { readXml } from './xml';

/**
 * Characters of a part and of the whole document: 10 full pages, as many as a
 * PDF may have. The tokens alone would let in three times as much, as a text
 * has no pictures of pages.
 */
export const TEXT_MAX_LENGTH = 40_000;

const ADDRESS_MAX_LENGTH = 2000;

/**
 * Left out with all they hold: what was deleted, how things looked before a
 * change, and the copy of a text box for old programs.
 */
const SKIPPED = new Set([
  'Fallback',
  'del',
  'moveFrom',
  'pPrChange',
  'rPrChange',
  'sectPrChange',
]);

type Paragraph = {
  text: string;
  look: ParagraphLook;
  level: number;
  /** Text boxes that hang on it. */
  boxes: string[];
};

/** A link: a field may also be something else, then it has no address. */
type Link = { instruction: string; address?: string; start: number };

const isOn = ({ val }: Record<string, string>) =>
  !['0', 'false', 'off'].includes(val);

const addressOfField = (instruction: string) =>
  /^\s*HYPERLINK\s+"([^"]+)"/i.exec(instruction)?.[1];

/** The address to write after the text of a link, unless the text says it. */
function shownAddress(address: string | undefined, text: string): string {
  if (!address || address.length > ADDRESS_MAX_LENGTH) return '';
  if (!/^(https?|mailto):/i.test(address)) return '';
  const target = address.replace(/^mailto:([^?]*).*$/i, '$1');
  const bare = target.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '');
  return text.toLowerCase().includes(bare.toLowerCase()) ? '' : ` <${target}>`;
}

/** Cells of one line each are one line; others hold texts of their own. */
function rowOf(cells: string[]): string {
  const filled = cells.filter((cell) => cell !== '');
  return filled.some((cell) => cell.includes('\n'))
    ? `\n${filled.join('\n\n')}\n`
    : filled.join(' | ');
}

/**
 * The text of the document, or of a header or footer of it, in the order of
 * the file: "#" before a heading, more of them the deeper it is, "- " before a point of a list, " | " between
 * short cells of a row, an address in <> after the text of its link.
 */
export function readPart(
  xml: string,
  styleOf: ReturnType<typeof readStyles>,
  linkOf: (id: string) => string | undefined,
): string {
  /** Lines of the part, of the cell or the text box that is open. */
  const blocks: string[][] = [[]];
  const paragraphs: Paragraph[] = [];
  const tables: { rows: string[]; cells: string[] }[] = [];
  const links: Link[] = [];
  const fields: Link[] = [];
  /** Of the runs that are open: a text box is inside of one. */
  const hiddenRuns: boolean[] = [];
  /** Of the forms that are open: whether only a hint what to write is there. */
  const hints: boolean[] = [];
  let length = 0;
  let skipped = 0;
  let inProperties = false;
  let reading: 'text' | 'instruction' | undefined;

  const write = (text: string) => {
    const paragraph = paragraphs.at(-1);
    if (paragraph && !hiddenRuns.at(-1) && !hints.includes(true)) {
      length += text.length;
      if (length > TEXT_MAX_LENGTH) throw new TooLongError();
      paragraph.text += text;
    }
  };
  const startLink = (address?: string): Link => ({
    instruction: '',
    address,
    start: paragraphs.at(-1)?.text.length ?? 0,
  });
  const endLink = (link: Link | undefined) => {
    if (!link) return;
    const text = paragraphs.at(-1)?.text.slice(link.start) ?? '';
    const address = link.address ?? addressOfField(link.instruction);
    write(shownAddress(address, text));
  };
  const closeBlock = () => (blocks.pop() ?? []).join('\n').trim();

  const openInProperties = (
    name: string,
    attributes: Record<string, string>,
  ) => {
    const paragraph = paragraphs.at(-1);
    if (!paragraph) return;
    const { val } = attributes;
    if (name === 'pStyle') paragraph.look = styleOf(val);
    else if (name === 'numId') paragraph.look.list = isListId(val);
    else if (name === 'ilvl') paragraph.level = Number(val) || 0;
    else if (name === 'outlineLvl') {
      paragraph.look.heading = headingOf(val);
    }
  };

  const open: Record<string, (attributes: Record<string, string>) => void> = {
    p: () =>
      paragraphs.push({
        text: '',
        look: { list: false, heading: 0 },
        level: 0,
        boxes: [],
      }),
    pPr: () => (inProperties = true),
    r: () => hiddenRuns.push(false),
    vanish: (attributes) => {
      if (hiddenRuns.length)
        hiddenRuns[hiddenRuns.length - 1] = isOn(attributes);
    },
    t: () => (reading = 'text'),
    instrText: () => (reading = 'instruction'),
    tab: () => write('\t'),
    ptab: () => write('\t'),
    br: () => write('\n'),
    cr: () => write('\n'),
    noBreakHyphen: () => write('-'),
    hyperlink: ({ id }) => links.push(startLink(id && linkOf(id))),
    fldSimple: ({ instr }) =>
      links.push(startLink(addressOfField(instr ?? ''))),
    fldChar: ({ fldCharType }) => {
      if (fldCharType === 'begin') fields.push(startLink());
      else if (fldCharType === 'end') endLink(fields.pop());
    },
    sdt: () => hints.push(false),
    showingPlcHdr: (attributes) => {
      if (hints.length) hints[hints.length - 1] = isOn(attributes);
    },
    tbl: () => tables.push({ rows: [], cells: [] }),
    tc: () => blocks.push([]),
    txbxContent: () => blocks.push([]),
  };

  const close: Record<string, () => void> = {
    p: () => {
      const paragraph = paragraphs.pop();
      if (!paragraph) return;
      const { look, level, boxes } = paragraph;
      const text = paragraph.text.trimEnd();
      const mark = look.heading
        ? `${'#'.repeat(look.heading)} `
        : look.list
          ? `${'  '.repeat(Math.min(level, 8))}- `
          : '';
      blocks.at(-1)?.push(text.trim() && mark + text, ...boxes);
    },
    pPr: () => (inProperties = false),
    r: () => hiddenRuns.pop(),
    t: () => (reading = undefined),
    instrText: () => (reading = undefined),
    hyperlink: () => endLink(links.pop()),
    fldSimple: () => endLink(links.pop()),
    sdt: () => hints.pop(),
    tc: () => tables.at(-1)?.cells.push(closeBlock()),
    tr: () => {
      const table = tables.at(-1);
      table?.rows.push(rowOf(table.cells.splice(0)));
    },
    tbl: () => blocks.at(-1)?.push(...(tables.pop()?.rows ?? []), ''),
    txbxContent: () => {
      const text = closeBlock();
      if (text) paragraphs.at(-1)?.boxes.push('', text, '');
    },
  };

  readXml(xml, {
    open: (name, attributes) => {
      if (skipped || SKIPPED.has(name)) skipped++;
      else if (inProperties) openInProperties(name, attributes);
      else if (Object.hasOwn(open, name)) open[name](attributes);
    },
    close: (name) => {
      if (skipped) skipped--;
      else if (
        (!inProperties || name === 'pPr') &&
        Object.hasOwn(close, name)
      ) {
        close[name]();
      }
    },
    text: (text) => {
      if (skipped) return;
      if (reading === 'text') write(text);
      const field = fields.at(-1);
      if (reading === 'instruction' && field) field.instruction += text;
    },
  });
  return closeBlock();
}
