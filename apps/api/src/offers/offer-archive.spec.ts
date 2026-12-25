import { buffer } from 'node:stream/consumers';
import { unzipSync } from 'fflate';
import { archiveDisposition, archiveOf } from './offer-archive';

const printed = (fileName: string, text: string) => () =>
  Promise.resolve({
    pdf: Buffer.from(text),
    disposition: `attachment; filename="x"; filename*=UTF-8''${encodeURIComponent(fileName)}`,
  });

describe('archiveOf', () => {
  it('packs the PDFs in their order under names of their own', async () => {
    const bytes = await buffer(
      archiveOf([
        printed('J. D..pdf', 'first'),
        printed('J. D..pdf', 'second'),
        printed('Инженер 7.pdf', 'third'),
        printed('../a/b.pdf', ''),
      ]),
    );
    const files = Object.entries(unzipSync(bytes)).map(([name, data]) => [
      name,
      Buffer.from(data).toString(),
    ]);
    expect(files).toEqual([
      ['1. J. D..pdf', 'first'],
      ['2. J. D..pdf', 'second'],
      ['3. Инженер 7.pdf', 'third'],
      ['4. .. a b.pdf', ''],
    ]);
  });

  it('breaks off when a PDF is gone', async () => {
    const gone = () => Promise.reject(new Error('gone'));
    await expect(
      buffer(archiveOf([printed('a.pdf', 'a'), gone])),
    ).rejects.toThrow('gone');
  });
});

describe('archiveDisposition', () => {
  it.each([
    ['Payment "service"', 'Payment service.zip'],
    ['Команда: банк', 'Команда банк.zip'],
    ["It's (new)", "It's (new).zip"],
    ['///', 'CV.zip'],
    [`${'x'.repeat(99)}😀`, `${'x'.repeat(99)}.zip`],
    ['a\r\nSet-Cookie: b', 'a Set-Cookie b.zip'],
  ])('names the archive of %j', (title, name) => {
    const header = archiveDisposition(title);
    const encoded = /filename\*=UTF-8''(\S+)$/.exec(header)?.[1] ?? '';
    expect(decodeURIComponent(encoded)).toBe(name);
    expect(header).toMatch(/^[\x20-\x7e]+$/);
  });
});
