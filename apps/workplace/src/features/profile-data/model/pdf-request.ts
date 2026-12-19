/**
 * `?import=pdf`: the site links here with it ("Fill in from your PDF"), so the
 * dialog that reads a PDF opens once the user has signed up or in. The site
 * writes the same address in `pdfImportPath` of `apps/web/lib/site.ts`.
 */
const KEY = "import";
const VALUE = "pdf";

export const asksForPdfImport = (search: URLSearchParams) => search.get(KEY) === VALUE;

/** The address without the request, so "back" or a reload does not open the dialog again. */
export function withoutPdfImport(search: URLSearchParams): URLSearchParams {
  const rest = new URLSearchParams(search);
  rest.delete(KEY);
  return rest;
}
