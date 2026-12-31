import { strToU8, zipSync } from "fflate";

/** Undefined leaves the cell empty. */
export type SheetCell = string | number | undefined;

export type Sheet = {
  /** At most 31 characters, none of []:*?/\ */
  name: string;
  /** The first row is the heading; it stays in sight, as the first column does. */
  rows: SheetCell[][];
  /** Of the columns, in characters; the last one is of all after it. */
  widths: number[];
  /** Whether the headings get the buttons that filter and sort. */
  filtered?: boolean;
};

const TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
/** The first day a ZIP archive knows: when a file was made says nothing. */
const MADE = new Date(1980, 0, 1);

const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const MAIN = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const DOCUMENT = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const PACKAGE = "http://schemas.openxmlformats.org/package/2006";
const PART = "application/vnd.openxmlformats-officedocument.spreadsheetml";

/** Places in `cellXfs` of the styles. */
const STYLE = { text: 1, heading: 2, number: 3 };

/**
 * Text cells have the format "text" and the mark of a leading apostrophe (`quotePrefix`), so what looks like a formula
 * stays a text also after somebody edits the cell.
 */
const STYLES = `${HEAD}<styleSheet xmlns="${MAIN}">
<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>
<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>
<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
${[0, 1]
  .map(
    (font) =>
      `<xf numFmtId="49" fontId="${font}" fillId="0" borderId="0" xfId="0" quotePrefix="1" applyNumberFormat="1" applyFont="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>`,
  )
  .join("\n")}
<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="top"/></xf></cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`;

/** A text as XML takes it: without the characters it forbids, and "_x0041_" not read as "A" by Excel. */
const escaped = (text: string): string =>
  text
    // eslint-disable-next-line no-control-regex -- these are what XML forbids
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, "")
    .replace(/_(?=x[0-9A-Fa-f]{4}_)/g, "_x005F_")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

/** "A", "Z", "AA". */
function columnName(index: number): string {
  const letter = String.fromCharCode(65 + (index % 26));
  return index < 26 ? letter : columnName(Math.floor(index / 26) - 1) + letter;
}

function cellOf(value: SheetCell, column: number, row: number): string {
  if (value === undefined) return "";
  const place = `r="${columnName(column)}${row + 1}"`;
  if (typeof value === "number") return `<c ${place} s="${STYLE.number}"><v>${value}</v></c>`;
  // Never a formula (<f>), whatever the text is
  const style = row === 0 ? STYLE.heading : STYLE.text;
  return `<c ${place} s="${style}" t="inlineStr"><is><t xml:space="preserve">${escaped(value)}</t></is></c>`;
}

function sheetOf({ rows, widths, filtered }: Sheet, index: number): string {
  const count = rows[0]?.length ?? 0;
  const columns = Array.from({ length: count }, (_, column) => {
    const width = widths[column] ?? widths.at(-1) ?? 10;
    return `<col min="${column + 1}" max="${column + 1}" width="${width}" customWidth="1"/>`;
  });
  const lines = rows.map(
    (cells, row) => `<row r="${row + 1}">${cells.map((value, column) => cellOf(value, column, row)).join("")}</row>`,
  );
  const all = `A1:${columnName(Math.max(count - 1, 0))}${rows.length}`;
  return `${HEAD}<worksheet xmlns="${MAIN}"><sheetViews><sheetView workbookViewId="0"${index === 0 ? ' tabSelected="1"' : ""}><pane xSplit="1" ySplit="1" topLeftCell="B2" activePane="bottomRight" state="frozen"/></sheetView></sheetViews><cols>${columns.join("")}</cols><sheetData>${lines.join("")}</sheetData>${filtered ? `<autoFilter ref="${all}"/>` : ""}</worksheet>`;
}

/** An Excel file. Every text in it stays a text, also one that starts as a formula does. */
export function xlsx(sheets: Sheet[]): Blob {
  const numbered = sheets.map((sheet, index) => ({ ...sheet, id: index + 1 }));
  const files: Record<string, string> = {
    "[Content_Types].xml": `${HEAD}<Types xmlns="${PACKAGE}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${PART}.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${PART}.styles+xml"/>${numbered.map(({ id }) => `<Override PartName="/xl/worksheets/sheet${id}.xml" ContentType="${PART}.worksheet+xml"/>`).join("")}</Types>`,
    "_rels/.rels": `${HEAD}<Relationships xmlns="${PACKAGE}/relationships"><Relationship Id="rId1" Type="${DOCUMENT}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    "xl/workbook.xml": `${HEAD}<workbook xmlns="${MAIN}" xmlns:r="${DOCUMENT}"><sheets>${numbered.map(({ id, name }) => `<sheet name="${escaped(name)}" sheetId="${id}" r:id="rId${id}"/>`).join("")}</sheets></workbook>`,
    "xl/_rels/workbook.xml.rels": `${HEAD}<Relationships xmlns="${PACKAGE}/relationships">${numbered.map(({ id }) => `<Relationship Id="rId${id}" Type="${DOCUMENT}/worksheet" Target="worksheets/sheet${id}.xml"/>`).join("")}<Relationship Id="rId${sheets.length + 1}" Type="${DOCUMENT}/styles" Target="styles.xml"/></Relationships>`,
    "xl/styles.xml": STYLES,
    ...Object.fromEntries(numbered.map((sheet, index) => [`xl/worksheets/sheet${sheet.id}.xml`, sheetOf(sheet, index)])),
  };
  const archive = zipSync(Object.fromEntries(Object.entries(files).map(([name, text]) => [name, strToU8(text)])), {
    mtime: MADE,
  });
  return new Blob([archive], { type: TYPE });
}
