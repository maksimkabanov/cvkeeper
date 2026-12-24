import {
  attachmentDisposition,
  pdfFileName,
  PRINT_ORIGIN,
  printRequest,
} from './print-requests';

describe('printRequest', () => {
  it('serves the document at the print origin', () => {
    expect(printRequest(`${PRINT_ORIGIN}/`)).toEqual({ kind: 'document' });
  });

  it('serves template fonts from disk', () => {
    const answer = printRequest(
      `${PRINT_ORIGIN}/api/render/fonts/roboto/roboto-latin-400-normal.woff2`,
    );
    expect(answer).toEqual({
      kind: 'font',
      path: expect.stringMatching(/roboto-latin-400-normal\.woff2$/),
    });
  });

  it.each([
    'https://example.com/photo.png',
    'http://169.254.169.254/latest/meta-data',
    'http://localhost:3002/api/profile-data',
    `${PRINT_ORIGIN}/api/render/fonts/roboto/../../../etc/passwd`,
    `${PRINT_ORIGIN}/api/render/fonts/unknown/a.woff2`,
    `${PRINT_ORIGIN}/api/render/preview`,
    `${PRINT_ORIGIN}/?x=1`,
    'not a url',
  ])('blocks %s', (url) => {
    expect(printRequest(url)).toEqual({ kind: 'blocked' });
  });
});

describe('pdfFileName', () => {
  it('names the file after the person', () => {
    expect(pdfFileName('Alex Morgan')).toBe('Alex Morgan.pdf');
    expect(pdfFileName('Анна Иванова')).toBe('Анна Иванова.pdf');
    expect(pdfFileName('A. M.')).toBe('A. M.pdf');
  });

  it('drops characters a file name cannot hold', () => {
    expect(pdfFileName(' a/b\\c:"d"\n<e> ')).toBe('a b c d e.pdf');
  });

  it('falls back to "resume" and caps the length', () => {
    expect(pdfFileName('  ')).toBe('resume.pdf');
    expect(pdfFileName('x'.repeat(300))).toBe(`${'x'.repeat(100)}.pdf`);
  });

  it('leaves no half of an emoji, which no header can hold', () => {
    const cut = pdfFileName(`${'x'.repeat(99)}😀`);
    expect(cut).toBe(`${'x'.repeat(99)}.pdf`);
    expect(pdfFileName('Jane \ud83d')).toBe('Jane.pdf');
    expect(() => attachmentDisposition(cut)).not.toThrow();
  });
});

describe('attachmentDisposition', () => {
  it('gives an ASCII name and the UTF-8 one', () => {
    expect(attachmentDisposition('Анна.pdf')).toBe(
      `attachment; filename="____.pdf"; filename*=UTF-8''%D0%90%D0%BD%D0%BD%D0%B0.pdf`,
    );
  });
});
