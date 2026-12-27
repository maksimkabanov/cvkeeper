import { readXml } from './xml';

export type ParagraphLook = {
  list: boolean;
  /** 1 for the main ones, 0 for a text that is no heading. */
  heading: number;
};

type Style = Partial<ParagraphLook> & { basedOn?: string };

/** Level 9 of the file is the text of the body. */
export const headingOf = (level: string) => (Number(level) + 1) % 10 || 0;

/** 0 takes a paragraph out of the list its style puts it in. */
export const isListId = (id: string) => id !== '0';

/** What the styles of a document say of their paragraphs, by the id of the style. */
export function readStyles(xml: string): (id: string) => ParagraphLook {
  const styles = new Map<string, Style>();
  let style: Style = {};
  readXml(xml, {
    open: (name, { styleId, val }) => {
      if (name === 'style') styles.set(styleId, (style = {}));
      else if (name === 'basedOn') style.basedOn = val;
      else if (name === 'numId') style.list = isListId(val);
      else if (name === 'outlineLvl') style.heading = headingOf(val);
      else if (name === 'name') {
        // The same in every language of Word
        const level = /^heading ([1-9])$/i.exec(val)?.[1];
        if (level) style.heading ??= Number(level);
      }
    },
    close: (name) => {
      if (name === 'style') style = {};
    },
  });

  return (id) => {
    const look: Partial<ParagraphLook> = {};
    // A style of a damaged file may be based on itself
    const seen = new Set<Style>();
    let next = styles.get(id);
    while (next && !seen.has(next)) {
      seen.add(next);
      look.list ??= next.list;
      look.heading ??= next.heading;
      next = next.basedOn === undefined ? undefined : styles.get(next.basedOn);
    }
    return { list: look.list ?? false, heading: look.heading ?? 0 };
  };
}
