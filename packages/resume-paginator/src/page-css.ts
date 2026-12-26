/**
 * Styles of the pages the browser script builds. The renderer puts them in
 * every resume page before the template's own styles, which may override the
 * `--pg-*` variables (page margins in particular).
 *
 * Pages are A4. The source flow sits in `.pg-measure`, a hidden page of
 * unlimited height, until the script has copied it onto real pages.
 */
export const PAGE_CSS = `
:root {
  --pg-width: 210mm;
  --pg-height: 297mm;
  --pg-margin-top: 14mm;
  --pg-margin-right: 14mm;
  --pg-margin-bottom: 14mm;
  --pg-margin-left: 14mm;
  --pg-gap: 16px;
  --pg-scale: 1;
}
html, body { margin: 0; padding: 0; }
/*
 * Phone browsers enlarge small text in wide blocks, after the pages are laid
 * out and more so under \`zoom\`. CSS resets (Tailwind's preflight) turn it off
 * the same way; this document stands alone and has none.
 */
html { -webkit-text-size-adjust: 100%; text-size-adjust: 100%; }
.pg-page {
  position: relative;
  box-sizing: border-box;
  width: var(--pg-width);
  height: var(--pg-height);
  overflow: hidden;
  background: #fff;
  /* Keep backgrounds (header bands, cards, pills) when printing. */
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}
.pg-body {
  position: absolute;
  top: var(--pg-margin-top);
  right: var(--pg-margin-right);
  bottom: var(--pg-margin-bottom);
  left: var(--pg-margin-left);
}
.pg-body > * { display: flow-root; margin: 0; }
.pg-footer {
  position: absolute;
  right: var(--pg-margin-right);
  bottom: 6mm;
  left: var(--pg-margin-left);
  display: flex;
  justify-content: space-between;
  gap: 8mm;
  color: #555c66;
  font: 8pt/1.2 var(--font, sans-serif);
}
.pg-footer[hidden] { display: none; }
.pg-footer-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.pg-footer-number { flex: none; margin-left: auto; }
.pg-measure {
  position: absolute;
  top: 0;
  left: 0;
  height: auto;
  padding: var(--pg-margin-top) var(--pg-margin-right) 0 var(--pg-margin-left);
  visibility: hidden;
  pointer-events: none;
}
.pg-measure .pg-body { position: static; }
@media screen {
  html { background: #e5e7eb; }
  .pg-pages {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--pg-gap);
    padding: var(--pg-gap) 0;
    zoom: var(--pg-scale);
  }
  .pg-page { box-shadow: 0 1px 4px rgb(0 0 0 / 0.18); }
}
/*
 * Unpaged, for windows too narrow for a page (\`data-pg-narrow\`): the source
 * itself, as wide as the window. A template adapts its own columns to it with
 * \`[data-pg-view='unpaged']\`.
 */
html[data-pg-view='unpaged'] {
  --pg-margin-right: 5mm;
  --pg-margin-left: 5mm;
  background: #fff;
}
html[data-pg-view='unpaged'] .pg-pages { display: none; }
html[data-pg-view='unpaged'] .pg-measure {
  position: static;
  display: block;
  width: auto;
  padding-bottom: var(--pg-margin-bottom);
  box-shadow: none;
  visibility: visible;
  pointer-events: auto;
}
@media print {
  @page { size: A4; margin: 0; }
  html { background: #fff; }
  .pg-page { break-after: page; }
  .pg-page:last-child { break-after: auto; }
  .pg-measure { display: none; }
}
`;
