import { isDocx } from './docx/docx-text';
import type { ResumeFileProblem } from './resume-extractor';

/** What the old programs of Office wrote, and Word for a file with a password. */
const OLE_FILE = Buffer.from('d0cf11e0a1b11ae1', 'hex');
const ENCRYPTED = Buffer.from('EncryptedPackage', 'utf16le');

const ZIP_FILE = Buffer.from('PK\x03\x04');

const startsWith = (file: Buffer, start: Buffer) =>
  file.subarray(0, start.length).equals(start);

/** The kind of a file the model can read, by its content; its name says nothing. */
export function kindOf(file: Buffer): 'pdf' | 'docx' | undefined {
  if (startsWith(file, ZIP_FILE)) return isDocx(file) ? 'docx' : undefined;
  // The header may come after some other bytes, as PDF readers allow
  return file.subarray(0, 1024).includes('%PDF-') ? 'pdf' : undefined;
}

/** Why a file of no such kind is refused. */
export function problemOfKind(file: Buffer): ResumeFileProblem {
  if (!startsWith(file, OLE_FILE)) return 'WRONG_FORMAT';
  return file.includes(ENCRYPTED) ? 'UNREADABLE' : 'OLD_WORD';
}
