import type { MailLanguage } from './mail-language';

/** Public address of the site. The same as `SITE_URL` of `apps/web/lib/site.ts`. */
export const SITE_URL = 'https://cvkeeper.maxkab.com';

/** Where people write to us. The same as `CONTACT_EMAIL` of `apps/web/lib/legal.ts`. */
export const CONTACT_EMAIL = 'ceo@maxkab.com';

/** An address of the stack itself: `SITE_URL` names production everywhere. */
export const siteUrl = (path: string): string =>
  `${(process.env.SITE_URL?.trim() || SITE_URL).replace(/\/+$/, '')}${path}`;

/**
 * Where the links of an email that open the workplace lead: each stack has its
 * own accounts, so staging links to staging.
 */
export const workplaceUrl = (path: string): string =>
  siteUrl(`/workplace${path}`);

/** Pictures are links to files of the site, never attachments. */
const LOGO_URL = `${SITE_URL}/apple-icon.png`;

const FONT =
  "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

/** The part of the email in which its layout differs from plain text. */
export type EmailBlock =
  | { type: 'text' | 'note'; text: string }
  | { type: 'code'; code: string }
  | { type: 'button'; text: string; url: string }
  | { type: 'link'; before: string; text: string; url: string };

function block(part: EmailBlock): string {
  switch (part.type) {
    case 'text':
      return `<p class="ink" style="margin:0 0 16px;font-size:16px;line-height:24px;color:#10201e;">${part.text}</p>`;
    case 'note':
      return `<p class="muted" style="margin:0 0 16px;font-size:14px;line-height:21px;color:#51615e;">${part.text}</p>`;
    case 'link':
      return `<p class="muted" style="margin:0 0 16px;font-size:14px;line-height:21px;color:#51615e;">${part.before} <a class="accent" href="${part.url}" style="color:#0f766e;">${part.text}</a>.</p>`;
    case 'button':
      return `<p style="margin:0 0 20px;"><a href="${part.url}" style="display:inline-block;padding:12px 20px;border-radius:10px;background:#0f766e;color:#ffffff;font-size:16px;line-height:24px;font-weight:600;text-decoration:none;">${part.text}</a></p>`;
    case 'code':
      // The digits stay one piece of text, spaced with CSS alone, or mail
      // programs would not find the code to autofill it
      return `<p class="code" style="margin:0 0 16px;padding:18px 0 18px 8px;border-radius:12px;background:#eff5f3;text-align:center;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:34px;line-height:40px;font-weight:700;letter-spacing:8px;color:#0f766e;">${part.code}</p>`;
  }
}

/**
 * The HTML of an email: tables and inline styles, as mail programs know little
 * else. The texts go in as they are: pass only our own, never a user's.
 */
export function layoutHtml(
  language: MailLanguage,
  title: string,
  blocks: EmailBlock[],
): string {
  return `<!DOCTYPE html>
<html lang="${language}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<title>${title}</title>
<style>
:root { color-scheme: light dark; }
a[x-apple-data-detectors] { color: inherit !important; text-decoration: none !important; }
@media (prefers-color-scheme: dark) {
  .page { background: #0b1513 !important; }
  .card { background: #13211f !important; border-color: #27403c !important; }
  .ink { color: #e8f0ee !important; }
  .muted { color: #9fb1ad !important; }
  .accent { color: #5eead4 !important; }
  .code { background: #0b1513 !important; color: #5eead4 !important; }
}
</style>
</head>
<body class="page" style="margin:0;padding:0;background:#eff5f3;">
<table role="presentation" class="page" width="100%" cellpadding="0" cellspacing="0" style="background:#eff5f3;font-family:${FONT};">
<tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;">
<tr><td style="padding:0 0 20px;">
<table role="presentation" cellpadding="0" cellspacing="0"><tr>
<td style="padding-right:8px;"><img src="${LOGO_URL}" width="36" height="36" alt="" style="display:block;border:0;border-radius:8px;"></td>
<td class="ink" style="font-size:18px;font-weight:600;color:#10201e;">cvkeeper</td>
</tr></table>
</td></tr>
<tr><td class="card" style="padding:32px 28px 16px;background:#ffffff;border:1px solid #dde6e3;border-radius:16px;">
<h1 class="ink" style="margin:0 0 12px;font-size:24px;line-height:30px;font-weight:700;color:#10201e;">${title}</h1>
${blocks.map(block).join('\n')}
</td></tr>
<tr><td align="center" style="padding:20px 0 0;font-size:13px;line-height:20px;">
<a class="muted" href="${SITE_URL}/${language}" style="color:#51615e;text-decoration:none;">cvkeeper.maxkab.com</a>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>
`;
}

/** The same blocks for programs that show no HTML. */
export function layoutText(blocks: EmailBlock[]): string {
  const paragraphs = blocks.map((part) => {
    if (part.type === 'code') return part.code;
    if (part.type === 'button') return `${part.text}: ${part.url}`;
    if (part.type === 'link') return `${part.before} ${part.text}: ${part.url}`;
    return part.text;
  });
  return `${paragraphs.join('\n\n')}\n`;
}
