import { docxOf, p } from '../../test/docx-file';
import { kindOf, problemOfKind } from './resume-file';

const ole = (content = '') =>
  Buffer.concat([
    Buffer.from('d0cf11e0a1b11ae1', 'hex'),
    Buffer.from(content, 'utf16le'),
  ]);

describe('the kind of a resume file', () => {
  it.each([
    ['a PDF', Buffer.from('%PDF-1.7'), 'pdf'],
    ['a PDF after other bytes', Buffer.from('\n\n%PDF-1.7'), 'pdf'],
    ['a DOCX', docxOf(p('Jane')), 'docx'],
    ['a table', docxOf('', { main: 'xl/workbook.xml' }), undefined],
    ['a damaged archive', Buffer.from('PK\x03\x04 %PDF-1.7'), undefined],
    ['a text', Buffer.from('Jane Doe'), undefined],
  ])('knows %s by its content', (_what, file, kind) => {
    expect(kindOf(file)).toBe(kind);
  });

  it.each([
    ['OLD_WORD', ole('WordDocument')],
    ['UNREADABLE', ole('EncryptedPackage')],
    ['WRONG_FORMAT', Buffer.from('Jane Doe')],
  ])('refuses with %s', (problem, file) => {
    expect(problemOfKind(file)).toBe(problem);
  });
});
