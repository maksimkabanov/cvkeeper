import { existsSync } from 'node:fs';
import { fontCss, fontFilePath, RESUME_FONTS } from './fonts';

describe('fonts', () => {
  it('points @font-face rules at the font route', () => {
    const css = fontCss('roboto');
    expect(css).toContain("font-family: 'Roboto'");
    expect(css).toContain(
      'url(/api/render/fonts/roboto/roboto-latin-400-normal.woff2)',
    );
    expect(css).not.toContain('./files/');
  });

  it.each(['arial', 'times'] as const)('loads no files for %s', (font) => {
    expect(fontCss(font)).not.toContain('@font-face');
  });

  it.each(RESUME_FONTS)('serves every file the CSS of %s names', (font) => {
    const css = fontCss(font);
    expect(css).toContain(':root { --font: ');
    for (const [, family, file] of css.matchAll(
      /url\(\/api\/render\/fonts\/([^/]+)\/([^)]+)\)/g,
    )) {
      expect(existsSync(fontFilePath(family, file) ?? '')).toBe(true);
    }
  });

  it('resolves only font files of known families', () => {
    expect(fontFilePath('roboto', 'roboto-latin-400-normal.woff2')).toMatch(
      /files[/\\]roboto-latin-400-normal\.woff2$/,
    );
    expect(fontFilePath('roboto', '../package.json')).toBeNull();
    expect(fontFilePath('toString', 'a.woff2')).toBeNull();
    expect(fontFilePath('comic', 'a.woff2')).toBeNull();
  });
});
