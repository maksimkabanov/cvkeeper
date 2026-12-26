/** A file of an archive. */
export type ZippedFile = { name: string; data: Uint8Array<ArrayBuffer> };

const LOCAL_HEADER = 0x04034b50;
const CENTRAL_HEADER = 0x02014b50;
const END = 0x06054b50;
/** The oldest version that reads such a file. */
const VERSION = 20;
/** The names are in UTF-8. */
const UTF8 = 0x0800;
/** 1 January 1980, the first day the format knows. */
const DATE = 0x0021;

/**
 * A ZIP archive of files that are compressed inside already, such as PDFs: they are stored as they are. For a few files,
 * well under the 4 GB of the format. `apps/api/src/offers/zip.ts` does the same as a stream.
 */
export function zip(files: ZippedFile[]): Blob {
  const parts: Uint8Array<ArrayBuffer>[] = [];
  const directory: Uint8Array<ArrayBuffer>[] = [];
  let offset = 0;
  for (const [index, name] of uniqueNames(files.map((file) => file.name)).entries()) {
    const data = files[index]!.data;
    const encoded = new TextEncoder().encode(name);
    /** The same in both headers: version, flags, method, time, date, checksum, both sizes, length of the name and of the rest. */
    const shared: Field[] = [
      [2, VERSION], [2, UTF8], [2, 0], [2, 0], [2, DATE],
      [4, crc32(data)], [4, data.length], [4, data.length], [2, encoded.length], [2, 0],
    ];
    const header = bytes([[4, LOCAL_HEADER], ...shared]);
    parts.push(header, encoded, data);
    directory.push(
      bytes([[4, CENTRAL_HEADER], [2, VERSION], ...shared, [2, 0], [2, 0], [2, 0], [4, 0], [4, offset]]),
      encoded,
    );
    offset += header.length + encoded.length + data.length;
  }
  const size = directory.reduce((sum, part) => sum + part.length, 0);
  const count = files.length;
  const end = bytes([[4, END], [2, 0], [2, 0], [2, count], [2, count], [4, size], [4, offset], [2, 0]]);
  return new Blob([...parts, ...directory, end], { type: "application/zip" });
}

/** Adds a number to a name that is there already; systems that ignore the case would keep only one of them. */
export function uniqueNames(names: string[]): string[] {
  const taken = new Set<string>();
  return names.map((name) => {
    const dot = name.lastIndexOf(".");
    const [base, extension] = dot > 0 ? [name.slice(0, dot), name.slice(dot)] : [name, ""];
    let unique = name;
    for (let number = 2; taken.has(unique.toLowerCase()); number++) unique = `${base} (${number})${extension}`;
    taken.add(unique.toLowerCase());
    return unique;
  });
}

/** The size in bytes and the value. */
type Field = [2 | 4, number];

function bytes(fields: Field[]): Uint8Array<ArrayBuffer> {
  const view = new DataView(new ArrayBuffer(fields.reduce((sum, [size]) => sum + size, 0)));
  let at = 0;
  for (const [size, value] of fields) {
    if (size === 2) view.setUint16(at, value, true);
    else view.setUint32(at, value, true);
    at += size;
  }
  return new Uint8Array(view.buffer);
}

const CRC_TABLE = Uint32Array.from({ length: 256 }, (_, byte) => {
  let value = byte;
  for (let bit = 0; bit < 8; bit++) value = value & 1 ? (value >>> 1) ^ 0xedb88320 : value >>> 1;
  return value;
});

function crc32(data: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of data) crc = CRC_TABLE[(crc ^ byte) & 0xff]! ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}
