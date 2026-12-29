import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { PUBLIC_PATH } from '../public-path';

/** Fonts a resume can be set in. */
export const RESUME_FONTS = ['arial', 'times', 'roboto', 'inter'] as const;
export type ResumeFont = (typeof RESUME_FONTS)[number];
export const DEFAULT_FONT: ResumeFont = 'arial';

/**
 * The `font-family` of each font. Arial and Times New Roman come from the
 * reader's system; the Docker image prints them with the Liberation fonts,
 * whose characters are as wide, so lines break the same.
 */
const FONT_STACKS: Record<ResumeFont, string> = {
  arial: "Arial, 'Liberation Sans', sans-serif",
  times: "'Times New Roman', 'Liberation Serif', serif",
  roboto: "Roboto, Arial, 'Liberation Sans', sans-serif",
  inter: "Inter, Arial, 'Liberation Sans', sans-serif",
};

/*
 * `--font-dots` is for `●○` of the levels of skills, which the served fonts lack.
 */

/** Fonts served from their `@fontsource` packages. */
const FONT_FAMILIES = {
  roboto: '@fontsource/roboto',
  inter: '@fontsource/inter',
} as const;

type FontFamily = keyof typeof FONT_FAMILIES;

/** The weights and styles templates use, as `@fontsource` names its CSS files. */
const VARIANTS = ['400', '400-italic', '500', '600', '700', '700-italic'];
const FILE = /^[a-z0-9-]+\.woff2?$/;

function isFontFamily(value: string): value is FontFamily {
  return Object.hasOwn(FONT_FAMILIES, value);
}

function packageDir(family: FontFamily): string {
  return dirname(require.resolve(`${FONT_FAMILIES[family]}/package.json`));
}

/**
 * The CSS that sets a page in a font: `--font`, which templates use as their
 * `font-family`, and for a served font its `@font-face` rules, every subset
 * included, pointing at this service's font route.
 */
export function fontCss(font: ResumeFont): string {
  const root = `:root { --font: ${FONT_STACKS[font]}; --font-dots: ${FONT_STACKS.arial}; }`;
  if (!isFontFamily(font)) return root;
  const dir = packageDir(font);
  const faces = VARIANTS.map((variant) =>
    readFileSync(join(dir, `${variant}.css`), 'utf8').replaceAll(
      'url(./files/',
      `url(${PUBLIC_PATH}/fonts/${font}/`,
    ),
  );
  return [...faces, root].join('\n');
}

/** Absolute path of a font file, or `null` when the name is not one. */
export function fontFilePath(family: string, file: string): string | null {
  if (!isFontFamily(family) || !FILE.test(file)) return null;
  return join(packageDir(family), 'files', file);
}
