import Papa from "papaparse";

/** Bytes above ASCII that follow each other, as in every Russian word; in a Spanish one they stand alone. */
const LETTERS_IN_A_ROW = 3;

function hasRunOfLetters(bytes: Uint8Array): boolean {
  let run = 0;
  return bytes.some((byte) => {
    run = byte >= 0xc0 ? run + 1 : 0;
    return run >= LETTERS_IN_A_ROW;
  });
}

/** The text of a file: Excel saves CSV in UTF-8, in UTF-16 or in the old encoding of the computer, and names none. */
export function decodeText(bytes: Uint8Array): string {
  const decode = (encoding: string, fatal = false) => new TextDecoder(encoding, { fatal }).decode(bytes);
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return decode("utf-16le");
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return decode("utf-16be");
  try {
    return decode("utf-8", true);
  } catch {
    return decode(hasRunOfLetters(bytes) ? "windows-1251" : "windows-1252");
  }
}

/** Whether it is a workbook of Excel, new (a ZIP archive) or old, whatever its name says. */
export const isWorkbook = (bytes: Uint8Array) =>
  (bytes[0] === 0x50 && bytes[1] === 0x4b) || (bytes[0] === 0xd0 && bytes[1] === 0xcf);

/** The rows of a CSV file without the empty ones. The separator is guessed from the first rows. */
export function parseCsv(text: string): string[][] {
  // Excel may name the separator in a line of its own
  const [line, delimiter] = /^sep=(.)\r?\n/i.exec(text) ?? [""];
  const { data } = Papa.parse<string[]>(text.slice(line.length), {
    delimiter,
    delimitersToGuess: [",", ";", "\t"],
    skipEmptyLines: "greedy",
  });
  return data.map((row) => row.map((cell) => cell.trim()));
}
