import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { PUBLIC_PATH } from '../public-path';

/** Font families templates may use, served from their `@fontsource` packages. */
export const FONT_FAMILIES = {
  roboto: '@fontsource/roboto',
  inter: '@fontsource/inter',
} as const;

export type FontFamily = keyof typeof FONT_FAMILIES;

/** A weight with an optional style, as `@fontsource` names its CSS files. */
const VARIANT = /^[1-9]00(-italic)?$/;
const FILE = /^[a-z0-9-]+\.woff2?$/;

export function isFontFamily(value: string): value is FontFamily {
  return Object.hasOwn(FONT_FAMILIES, value);
}

function packageDir(family: FontFamily): string {
  return dirname(require.resolve(`${FONT_FAMILIES[family]}/package.json`));
}

/**
 * `@font-face` rules for the given variants of a family (e.g. `400`,
 * `500-italic`), every subset included, pointing at this service's font route.
 */
export function fontFaceCss(family: FontFamily, variants: string[]): string {
  const dir = packageDir(family);
  return variants
    .map((variant) => {
      if (!VARIANT.test(variant)) {
        throw new Error(`Unknown font variant "${variant}" of ${family}`);
      }
      return readFileSync(join(dir, `${variant}.css`), 'utf8').replaceAll(
        'url(./files/',
        `url(${PUBLIC_PATH}/fonts/${family}/`,
      );
    })
    .join('\n');
}

/** Absolute path of a font file, or `null` when the name is not one. */
export function fontFilePath(family: string, file: string): string | null {
  if (!isFontFamily(family) || !FILE.test(file)) return null;
  return join(packageDir(family), 'files', file);
}
