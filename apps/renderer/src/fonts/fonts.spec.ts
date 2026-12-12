import { fontFaceCss, fontFilePath } from './fonts';

describe('fonts', () => {
  it('points @font-face rules at the font route', () => {
    const css = fontFaceCss('roboto', ['400']);
    expect(css).toContain("font-family: 'Roboto'");
    expect(css).toContain(
      'url(/api/render/fonts/roboto/roboto-latin-400-normal.woff2)',
    );
    expect(css).not.toContain('./files/');
  });

  it('rejects unknown variants', () => {
    expect(() => fontFaceCss('roboto', ['../../x'])).toThrow();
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
