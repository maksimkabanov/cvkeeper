import { Readable } from 'node:stream';
import type { PrintedPdf } from '../prints/renderer-client';
import { storableText } from '../storable-text';
import { zip } from './zip';

/** What some system refuses in the name of a file. */
const FORBIDDEN = /[\p{Cc}<>:"/\\|?*]+/gu;

const plain = (name: string) =>
  name.replace(FORBIDDEN, ' ').replace(/\s+/g, ' ').trim();

/** The name the renderer gave the PDF. */
function nameOf(disposition: string): string {
  const encoded = /filename\*=UTF-8''([^;]+)/i.exec(disposition)?.[1];
  return (encoded && plain(decodeURIComponent(encoded))) || 'CV.pdf';
}

/**
 * The PDFs in one ZIP, read one by one while it is sent. Numbered as on the
 * page: two people may have the same initials.
 */
export const archiveOf = (pdfs: (() => Promise<PrintedPdf>)[]): Readable =>
  Readable.from(
    zip(
      pdfs.map((load, index) => async () => {
        const { pdf, disposition } = await load();
        return { name: `${index + 1}. ${nameOf(disposition)}`, data: pdf };
      }),
    ),
    // Bytes, not one object at a time
    { objectMode: false },
  );

/** `Content-Disposition` of the archive, named after the offer. */
export function archiveDisposition(title: string): string {
  const name = `${storableText(plain(title).slice(0, 100)).trim() || 'CV'}.zip`;
  const ascii = name.replace(/[^\x20-\x7e]|%/g, '_');
  return `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(name).replace(/['()]/g, (c) => `%${c.charCodeAt(0).toString(16)}`)}`;
}
