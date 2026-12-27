import { SaxesParser } from 'saxes';

/** Names without their prefix: the two kinds of DOCX differ in namespaces only. */
export type XmlHandler = {
  open?: (name: string, attributes: Record<string, string>) => void;
  close?: (name: string) => void;
  text?: (text: string) => void;
};

/** Word nests a few dozen; more only makes the reading slow. */
const DEPTH_MAX = 250;

const localName = (name: string) => name.slice(name.indexOf(':') + 1);

/**
 * Reads XML of a stranger. The parser loads nothing and knows no entities but
 * those of XML itself; a document type, where others are declared, is refused,
 * as no part of a DOCX has one.
 */
export function readXml(xml: string, handler: XmlHandler): void {
  const parser = new SaxesParser();
  parser.on('error', (error) => {
    throw error;
  });
  parser.on('doctype', () => {
    throw new Error('A document type is not allowed');
  });
  let depth = 0;
  parser.on('opentag', ({ name, attributes }) => {
    if (++depth > DEPTH_MAX) throw new Error('Nested too deeply');
    handler.open?.(
      localName(name),
      Object.fromEntries(
        Object.entries(attributes).map(([key, value]) => [
          localName(key),
          value,
        ]),
      ),
    );
  });
  parser.on('closetag', ({ name }) => {
    depth--;
    handler.close?.(localName(name));
  });
  parser.on('text', (text) => handler.text?.(text));
  parser.on('cdata', (text) => handler.text?.(text));
  parser.write(xml).close();
}
