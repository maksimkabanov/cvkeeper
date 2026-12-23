type Entry = Record<string, unknown>;

/** More than a resume has; keeps a file made to be slow from holding the process. */
export const LINKS_MAX = 1000;

const hyphensIn = (text: string) => text.split('-').length - 1;
const withoutHyphens = (text: string) => text.replaceAll('-', '');

function urlOf(address: unknown): URL | undefined {
  return typeof address === 'string' && URL.canParse(address)
    ? new URL(address)
    : undefined;
}

/** What tells one page of a person from another: no query, no final slash. */
const pageOf = ({ origin, pathname }: URL) =>
  origin + pathname.replace(/\/$/, '');

/**
 * The pages links of the PDF point to, by their address without hyphens.
 * Found only where the file keeps them uncompressed, as the PDF of a LinkedIn
 * profile does: an unknown file meets no PDF parser here.
 */
function pagesOf(pdf: Buffer): Map<string, Set<string>> {
  const pages = new Map<string, Set<string>>();
  const links = pdf
    .toString('latin1')
    .matchAll(/\/URI ?\((https?:\/\/[^()\\\s]{1,2000})\)/g);
  let count = 0;
  for (const [, address] of links) {
    if (++count > LINKS_MAX) break;
    const url = urlOf(address);
    if (!url) continue;
    const page = pageOf(url);
    const key = withoutHyphens(page);
    pages.set(key, (pages.get(key) ?? new Set()).add(page));
  }
  return pages;
}

/** The last part of the path, as a person writes it. */
function usernameOf(page: string): string {
  const part = new URL(page).pathname.split('/').at(-1) ?? '';
  try {
    return decodeURIComponent(part);
  } catch {
    return part;
  }
}

/**
 * Repairs addresses of the person that lost a hyphen: a narrow column breaks
 * `/in/jane-doe` after it, and the model takes it for the hyphen of a broken
 * word. The address then leads to nobody, or to somebody else. Only puts
 * hyphens back, and only when a single link of the file fits.
 */
export function withLinksOfFile(resume: Entry, pdf: Buffer): Entry {
  const basics = resume.basics as (Entry & { profiles?: Entry[] }) | undefined;
  if (!basics) return resume;
  const pages = pagesOf(pdf);

  const repaired = (entry: Entry): Entry => {
    const { username } = entry;
    const url = urlOf(entry.url);
    if (!url) return entry;
    const read = pageOf(url);
    const fitting = pages.get(withoutHyphens(read));
    if (!fitting) return entry;

    const isRight = fitting.has(read);
    const [page] = isRight ? [read] : fitting;
    if (!isRight && (fitting.size > 1 || hyphensIn(page) <= hyphensIn(read))) {
      return entry;
    }
    const name = usernameOf(page);
    return {
      ...entry,
      ...(!isRight && { url: page + url.search + url.hash }),
      ...(typeof username === 'string' &&
        hyphensIn(username) < hyphensIn(name) &&
        withoutHyphens(username) === withoutHyphens(name) && {
          username: name,
        }),
    };
  };

  return {
    ...resume,
    basics: {
      ...repaired(basics),
      ...(basics.profiles && { profiles: basics.profiles.map(repaired) }),
    },
  };
}
