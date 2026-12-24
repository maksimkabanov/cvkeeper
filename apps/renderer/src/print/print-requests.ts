import { fontFilePath } from '../fonts/fonts';
import { PUBLIC_PATH } from '../public-path';

/**
 * Origin the printed page is opened at. Nothing is served there: every
 * request of the page is answered in-process (see `printRequest`), so the
 * name only has to be one that never resolves.
 */
export const PRINT_ORIGIN = 'http://print.invalid';

const FONT_PATH = new RegExp(
  `^${PUBLIC_PATH.replace(/\//g, '\\/')}/fonts/([^/]+)/([^/]+)$`,
);

export type PrintRequest =
  { kind: 'document' } | { kind: 'font'; path: string } | { kind: 'blocked' };

/**
 * How the print browser answers a request of the page: the document itself,
 * a font file from disk, or nothing. Photos come as `data:` URLs, which never
 * reach this point; anything else, https photos included, is blocked, so
 * resume data cannot make the server fetch a URL.
 */
export function printRequest(url: string): PrintRequest {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return { kind: 'blocked' };
  }
  if (parsed.origin !== PRINT_ORIGIN || parsed.search !== '') {
    return { kind: 'blocked' };
  }
  if (parsed.pathname === '/') return { kind: 'document' };
  const font = FONT_PATH.exec(parsed.pathname);
  const path = font ? fontFilePath(font[1], font[2]) : null;
  return path ? { kind: 'font', path } : { kind: 'blocked' };
}

/** Characters file systems or `Content-Disposition` do not take. */
const UNSAFE = /[\\/:*?"<>|\p{Cc}]+/gu;

/** Half of a character made of two, such as a cut emoji: `encodeURIComponent` throws on it. */
const HALF_CHARACTERS = /\p{Cs}/gu;

/** A file name for the PDF: the person's name, else `resume`. */
export function pdfFileName(name: string): string {
  const base = name.replace(UNSAFE, ' ').replace(/\s+/g, ' ').trim();
  const short = base.slice(0, 100).replace(HALF_CHARACTERS, '');
  // Initials end with a dot: `A. M..pdf`
  return `${short.replace(/[\s.]+$/, '') || 'resume'}.pdf`;
}

/**
 * `Content-Disposition` for a download: an ASCII fallback name for old
 * clients and the real one, which may hold any letters, as `filename*`.
 */
export function attachmentDisposition(fileName: string): string {
  const ascii = fileName.replace(/[^\x20-\x7e]/g, '_');
  return `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(fileName)}`;
}
