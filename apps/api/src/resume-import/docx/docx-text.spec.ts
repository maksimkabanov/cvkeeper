import { docxOf, p } from '../../../test/docx-file';
import { TEXT_MAX_LENGTH } from './docx-part';
import { docxText } from './docx-text';
import { TooLongError } from './too-long';
import { ENTRIES_MAX, UNPACKED_MAX_BYTES } from './zip-file';

const cell = (...content: string[]) => `<w:tc>${content.join('')}</w:tc>`;
const row = (...cells: string[]) => `<w:tr>${cells.join('')}</w:tr>`;
const table = (...rows: string[]) => `<w:tbl>${rows.join('')}</w:tbl>`;
const run = (content: string) => `<w:r>${content}</w:r>`;
const field = (instruction: string, text: string) =>
  run('<w:fldChar w:fldCharType="begin"/>') +
  run(`<w:instrText>${instruction}</w:instrText>`) +
  run('<w:fldChar w:fldCharType="separate"/>') +
  run(`<w:t>${text}</w:t>`) +
  run('<w:fldChar w:fldCharType="end"/>');

describe('docxText', () => {
  it('marks headings and points of lists, also those a style makes', () => {
    const styles = `
      <w:style w:styleId="1"><w:name w:val="heading 1"/></w:style>
      <w:style w:styleId="Big"><w:pPr><w:outlineLvl w:val="1"/></w:pPr></w:style>
      <w:style w:styleId="Bullet"><w:pPr><w:numPr><w:numId w:val="4"/></w:numPr></w:pPr></w:style>
      <w:style w:styleId="Mine"><w:basedOn w:val="Bullet"/></w:style>`;
    const file = docxOf(
      p('Work', '<w:pStyle w:val="1"/>') +
        p('Acme', '<w:pStyle w:val="Big"/>') +
        p('Led a team', '<w:pStyle w:val="Mine"/>') +
        p(
          'Of five',
          '<w:numPr><w:ilvl w:val="1"/><w:numId w:val="2"/></w:numPr>',
        ) +
        p(
          'Plain',
          '<w:pStyle w:val="Mine"/><w:numPr><w:numId w:val="0"/></w:numPr>',
        ),
      { parts: { styles } },
    );

    expect(docxText(file)).toBe(
      '# Work\n## Acme\n- Led a team\n  - Of five\nPlain',
    );
  });

  it('keeps short cells in one line and columns apart', () => {
    const file = docxOf(
      table(
        row(cell(p('2020')), cell(p('Acme')), cell(p(''))),
        row(
          cell(p('Skills'), p('Go')),
          cell(p('Jobs'), table(row(cell(p('2021')), cell(p('Umbrella'))))),
        ),
      ) + p('End'),
    );

    expect(docxText(file)).toBe(
      '2020 | Acme\n\nSkills\nGo\n\nJobs\n2021 | Umbrella\n\nEnd',
    );
  });

  it('reads a text box once, after the paragraph it hangs on', () => {
    const box = `<w:txbxContent>${p('In the box')}</w:txbxContent>`;
    const file = docxOf(
      `<w:p>${run(
        `<mc:AlternateContent><mc:Choice>${box}</mc:Choice><mc:Fallback>${box}</mc:Fallback></mc:AlternateContent>`,
      )}${run('<w:t>Beside it</w:t>')}</w:p>`,
    );

    expect(docxText(file)).toBe('Beside it\n\nIn the box');
  });

  it('puts headers first and footers last', () => {
    const file = docxOf(p('Body'), {
      parts: { footer: p('Foot'), header: p('Jane Doe') },
    });

    expect(docxText(file)).toBe('Jane Doe\n\nBody\n\nFoot');
  });

  it('writes the addresses links lead to, unless the text says them', () => {
    const links = {
      a: 'https://www.linkedin.com/in/jane-doe',
      b: 'https://jane.example/',
      c: 'mailto:jane@home.example?subject=Hi',
      d: 'file:///C:/secret.docx',
    };
    const link = (id: string, text: string) =>
      `<w:p><w:hyperlink r:id="${id}">${run(`<w:t>${text}</w:t>`)}</w:hyperlink></w:p>`;
    const file = docxOf(
      link('a', 'LinkedIn') +
        link('b', 'jane.example') +
        link('c', 'Write me') +
        link('d', 'File') +
        `<w:p>${field(' HYPERLINK "https://git.example/jane" ', 'Code')}</w:p>` +
        `<w:p>${field('PAGE', '1')}</w:p>`,
      { links },
    );

    expect(docxText(file).split('\n')).toEqual([
      'LinkedIn <https://www.linkedin.com/in/jane-doe>',
      'jane.example',
      'Write me <jane@home.example>',
      'File',
      'Code <https://git.example/jane>',
      '1',
    ]);
  });

  it.each([
    ['deleted text', `<w:del>${run('<w:t>Old</w:t>')}</w:del>`],
    ['hidden text', run('<w:rPr><w:vanish/></w:rPr><w:t>Old</w:t>')],
    [
      'a hint of a form nobody filled in',
      `<w:sdt><w:sdtPr><w:showingPlcHdr/></w:sdtPr><w:sdtContent>${run('<w:t>Old</w:t>')}</w:sdtContent></w:sdt>`,
    ],
  ])('leaves out %s', (_what, content) => {
    const file = docxOf(`<w:p>${content}${run('<w:t>New</w:t>')}</w:p>`);

    expect(docxText(file)).toBe('New');
  });

  it('keeps breaks, tabs and hyphens inside a paragraph', () => {
    const file = docxOf(
      `<w:p><w:pPr><w:tabs><w:tab w:val="left"/></w:tabs></w:pPr>${run(
        '<w:t>2020</w:t><w:tab/><w:t>Acme &amp; Co</w:t><w:br/><w:t>full</w:t><w:noBreakHyphen/><w:t>time</w:t>',
      )}</w:p>`,
    );

    expect(docxText(file)).toBe('2020\tAcme & Co\nfull-time');
  });

  it.each([
    ['a long text', docxOf(p('a'.repeat(TEXT_MAX_LENGTH + 1)))],
    ['a file that unpacks to too much', docxOf(' '.repeat(UNPACKED_MAX_BYTES))],
    [
      'an archive of too many files',
      docxOf(p('a'), {
        files: Object.fromEntries(
          Array.from({ length: ENTRIES_MAX }, (_, i) => [`${i}`, '']),
        ),
      }),
    ],
  ])('refuses %s as too long', (_what, file) => {
    expect(() => docxText(file)).toThrow(TooLongError);
  });

  it('loads no entity and refuses a file that declares some', () => {
    const file = docxOf('', {
      files: {
        'word/document.xml':
          '<!DOCTYPE d [<!ENTITY x SYSTEM "file:///etc/passwd">]><d><t>&x;</t></d>',
      },
    });

    expect(() => docxText(file)).toThrow('document type');
  });

  it('refuses a damaged archive', () => {
    const file = docxOf(p('Jane'));

    expect(() => docxText(file.subarray(0, file.length - 30))).toThrow();
  });
});
