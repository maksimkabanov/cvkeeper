import { crc32 } from 'node:zlib';

type File = { name: string; data: Buffer };

const LOCAL_HEADER = 0x04034b50;
const CENTRAL_HEADER = 0x02014b50;
const END = 0x06054b50;
/** The oldest version that reads such a file. */
const VERSION = 20;
/** The names are in UTF-8. */
const FLAGS = 0x0800;
/** Stored as it is: a PDF is compressed inside. */
const METHOD = 0;
/** 1 January 1980, the first day the format knows: when a PDF was made says nothing. */
const DOS_DATE = 0x0021;

/**
 * A ZIP archive, one file in memory at a time. The size of a file stands before
 * it, not after, as some programs unpack the archive while they read it. Without
 * ZIP64, so for less than 4 GB and 65536 files.
 */
export async function* zip(
  files: Iterable<() => Promise<File>>,
): AsyncGenerator<Buffer> {
  const central: Buffer[] = [];
  let offset = 0;
  for (const load of files) {
    const { name, data } = await load();
    const encoded = Buffer.from(name);
    /** The same 26 bytes in both headers. */
    const shared = Buffer.alloc(26);
    shared.writeUInt16LE(VERSION, 0);
    shared.writeUInt16LE(FLAGS, 2);
    shared.writeUInt16LE(METHOD, 4);
    shared.writeUInt16LE(DOS_DATE, 8);
    shared.writeUInt32LE(crc32(data), 10);
    shared.writeUInt32LE(data.length, 14);
    shared.writeUInt32LE(data.length, 18);
    shared.writeUInt16LE(encoded.length, 22);
    const local = Buffer.concat([uint32(LOCAL_HEADER), shared, encoded]);
    yield local;
    yield data;
    const rest = Buffer.alloc(14);
    rest.writeUInt32LE(offset, 10);
    central.push(
      uint32(CENTRAL_HEADER),
      uint16(VERSION),
      shared,
      rest,
      encoded,
    );
    offset += local.length + data.length;
  }
  const directory = Buffer.concat(central);
  yield directory;
  const count = central.length / 5;
  const end = Buffer.alloc(22);
  end.writeUInt32LE(END, 0);
  end.writeUInt16LE(count, 8);
  end.writeUInt16LE(count, 10);
  end.writeUInt32LE(directory.length, 12);
  end.writeUInt32LE(offset, 16);
  yield end;
}

function uint16(value: number): Buffer {
  const bytes = Buffer.alloc(2);
  bytes.writeUInt16LE(value);
  return bytes;
}

function uint32(value: number): Buffer {
  const bytes = Buffer.alloc(4);
  bytes.writeUInt32LE(value);
  return bytes;
}
