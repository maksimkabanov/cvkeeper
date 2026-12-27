import { inflateRawSync } from 'node:zlib';
import { TooLongError } from './too-long';

const END = 0x06054b50;
const END_LENGTH = 22;
const CENTRAL_HEADER = 0x02014b50;
const CENTRAL_LENGTH = 46;
const LOCAL_HEADER = 0x04034b50;
const LOCAL_LENGTH = 30;
const COMMENT_MAX = 0xffff;
const STORED = 0;
const DEFLATED = 8;

/** A document has a few dozen, one with many pictures a few hundred. */
export const ENTRIES_MAX = 2000;

/** Of all that is unpacked from one file. What Word writes for 10 pages takes 1 or 2 MB. */
export const UNPACKED_MAX_BYTES = 5 * 1024 * 1024;

type Entry = { method: number; packed: number; offset: number };

/**
 * Reads single files of an archive from a stranger. Nothing is unpacked before
 * it is asked for, and never more than `UNPACKED_MAX_BYTES` in all, whatever
 * the archive says about its sizes. Throws when the archive is damaged.
 */
export class ZipFile {
  private readonly entries = new Map<string, Entry>();
  private left = UNPACKED_MAX_BYTES;

  constructor(private readonly file: Buffer) {
    const end = this.endOfDirectory();
    const count = file.readUInt16LE(end + 10);
    if (count > ENTRIES_MAX) throw new TooLongError('Too many entries');
    let at = file.readUInt32LE(end + 16);
    for (let i = 0; i < count; i++) {
      if (file.readUInt32LE(at) !== CENTRAL_HEADER) {
        throw new Error('Damaged archive');
      }
      const nameEnd = at + CENTRAL_LENGTH + file.readUInt16LE(at + 28);
      this.entries.set(file.toString('utf8', at + CENTRAL_LENGTH, nameEnd), {
        method: file.readUInt16LE(at + 10),
        packed: file.readUInt32LE(at + 20),
        offset: file.readUInt32LE(at + 42),
      });
      at = nameEnd + file.readUInt16LE(at + 30) + file.readUInt16LE(at + 32);
    }
  }

  /** The text of a file, or undefined when the archive has none of this name. */
  read(name: string): string | undefined {
    const entry = this.entries.get(name);
    if (!entry) return undefined;
    const { method, packed, offset } = entry;
    if (this.file.readUInt32LE(offset) !== LOCAL_HEADER) {
      throw new Error('Damaged archive');
    }
    const start =
      offset +
      LOCAL_LENGTH +
      this.file.readUInt16LE(offset + 26) +
      this.file.readUInt16LE(offset + 28);
    const data = this.unpacked(
      method,
      this.file.subarray(start, start + packed),
    );
    this.left -= data.length;
    return data.toString('utf8');
  }

  private unpacked(method: number, data: Buffer): Buffer {
    if (method !== STORED && method !== DEFLATED) {
      throw new Error('Unknown compression');
    }
    if (method === STORED ? data.length > this.left : this.left <= 0) {
      throw new TooLongError('Too much to unpack');
    }
    if (method === STORED) return data;
    try {
      return inflateRawSync(data, { maxOutputLength: this.left });
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ERR_BUFFER_TOO_LARGE') {
        throw new TooLongError('Too much to unpack');
      }
      throw error;
    }
  }

  /** Stands at the end, before a comment of any text. */
  private endOfDirectory(): number {
    const last = this.file.length - END_LENGTH;
    for (let at = last; at >= Math.max(0, last - COMMENT_MAX); at--) {
      if (this.file.readUInt32LE(at) === END) return at;
    }
    throw new Error('Not an archive');
  }
}
