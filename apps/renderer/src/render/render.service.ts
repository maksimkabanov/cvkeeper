import { Injectable, NotFoundException } from '@nestjs/common';
import { PAGE_CSS } from '@repo/resume-paginator';
import { readFileSync } from 'node:fs';
import { fontCss } from '../fonts/fonts';
import { TemplateLibrary } from '../templates/template-library';
import type {
  PreviewRequestDto,
  RenderRequestDto,
} from './dto/render-request.dto';
import { type RenderSettings, resolveSettings } from './settings';
import { buildBrand, buildView, type ResumeView } from './view-model';

/**
 * The script that lays the page out, from `@repo/resume-paginator`. Kept in
 * memory in production; read again elsewhere, so `pnpm dev` picks up a
 * rebuilt paginator without a restart.
 */
let paginatorScript: string | null = null;
function paginator(): string {
  if (paginatorScript !== null) return paginatorScript;
  const script = readFileSync(
    require.resolve('@repo/resume-paginator/browser'),
    'utf8',
  );
  if (process.env.NODE_ENV === 'production') paginatorScript = script;
  return script;
}

/**
 * What a rendered page may load: inline styles and the inline paginator, fonts
 * from this service, and the photo as an https or `data:` URL. Nothing else,
 * so data shown in the page cannot make it reach out anywhere.
 */
const csp = (images: string) =>
  [
    "default-src 'none'",
    "style-src 'unsafe-inline'",
    "script-src 'unsafe-inline'",
    'font-src *',
    `img-src ${images}`,
  ].join('; ');

/**
 * What a page read by others has on top: links open in a tab of their own and
 * do not tell the site they lead to where the resume is. An https photo is left
 * out, as in the PDF: its host would see who reads the resume.
 */
const SHARED_HEAD = `<meta name="referrer" content="no-referrer">
<base target="_blank">
`;

/** Keeps text from closing the element it is inlined into. */
export const inline = (content: string, tag: 'style' | 'script') =>
  content.replace(new RegExp(`</${tag}`, 'gi'), `<\\/${tag}`);

export const escapeHtml = (value: string) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/** Goes onto every page but the first, see `addFooters` of the paginator. */
const footer = (names: (string | undefined)[]) =>
  `<div class="pg-footer" hidden><span class="pg-footer-name">${escapeHtml(
    names.filter(Boolean).join(' · '),
  )}</span><span class="pg-footer-number"></span></div>
`;

@Injectable()
export class RenderService {
  constructor(private readonly library: TemplateLibrary) {}

  /**
   * A complete HTML document: the template filled with the data, laid out on
   * A4 pages by the inlined paginator once fonts and images have loaded.
   */
  render(request: PreviewRequestDto, now: Date = new Date()): string {
    return this.document(request, now).html;
  }

  /**
   * The document for readers of a shared resume: pages on a computer, one
   * column on a phone, see `SHARED_HEAD` for the rest.
   */
  renderShared(request: RenderRequestDto, now: Date = new Date()): string {
    return this.document(request, now, true).html;
  }

  /**
   * What the resume shows, for its card: as on its page, so a photo the look
   * leaves out is not there. `changes` are settings of the card's own.
   */
  view(
    request: RenderRequestDto,
    changes: Partial<RenderSettings> = {},
  ): ResumeView {
    const { meta } = this.template(request.templateId);
    const settings = resolveSettings(meta.settings, request.settings);
    return buildView(
      request.data,
      { ...settings, ...changes },
      undefined,
      false,
      request.skillLevels,
    );
  }

  private template(id: string) {
    const template = this.library.get(id);
    if (!template) {
      throw new NotFoundException(`Template "${id}" does not exist`);
    }
    return template;
  }

  /** The HTML document with the name of the person whose resume it is. */
  document(
    request: PreviewRequestDto,
    now: Date = new Date(),
    shared = false,
  ): { html: string; name: string } {
    const template = this.template(request.templateId);
    const settings = resolveSettings(template.meta.settings, request.settings);
    const view = buildView(
      request.data,
      settings,
      now,
      request.editable,
      request.skillLevels,
    );
    if (request.brand) view.brand = buildBrand(request.brand);
    const title = view.basics.name || template.locales[settings.language].name;

    const showFooter = request.settings?.showFooter ?? Boolean(request.brand);
    const layout =
      (settings.smartPageBreaks ? '' : ' data-pg-flow') +
      (shared ? ' data-pg-narrow' : '');

    const html = `<!DOCTYPE html>
<html lang="${settings.language}">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${csp(shared ? 'data:' : 'data: https:')}">
${shared ? SHARED_HEAD : ''}<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<style>${inline(fontCss(settings.font), 'style')}</style>
<style>${inline(PAGE_CSS, 'style')}</style>
<style>:root { --accent: ${settings.accentColor}; }</style>
<style>${inline(template.css, 'style')}</style>
</head>
<body>
<div class="pg-page pg-measure"${layout}><div class="pg-body">${template.render(view)}</div></div>
${showFooter ? footer([request.brand?.name, view.basics.name]) : ''}<script>${inline(paginator(), 'script')}</script>
</body>
</html>
`;
    return { html, name: view.basics.name };
  }
}
