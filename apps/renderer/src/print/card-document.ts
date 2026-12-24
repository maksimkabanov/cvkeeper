import { fontCss } from '../fonts/fonts';
import { escapeHtml, inline } from '../render/render.service';
import type { ResumeView } from '../render/view-model';

/** The size messengers and social networks ask for. */
export const CARD_SIZE = { width: 1200, height: 630 };

/** More never fit into the line of skills. */
const SKILLS_MAX = 12;

/** `apps/web/app/icon.svg`. */
const LOGO =
  '<svg viewBox="0 0 24 24" width="52" height="52"><rect x="8" y="2" width="13" height="17" rx="2.5" fill="#c3dddb"/><rect x="3" y="5" width="13" height="17" rx="2.5" fill="#0f766e"/><path d="M6.5 10h6M6.5 13.5h6M6.5 17h3.5" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/></svg>';

const CSS = `
* { box-sizing: border-box; margin: 0; }
body { width: ${CARD_SIZE.width}px; height: ${CARD_SIZE.height}px; padding: 64px 72px 52px 88px;
  display: flex; flex-direction: column; overflow: hidden; font-family: var(--font);
  color: #14201f; background: #fff; border-left: 24px solid var(--accent); }
main { flex: 1; min-height: 0; display: flex; align-items: center; gap: 56px; }
img { flex: none; width: 260px; height: 260px; border-radius: 28px; object-fit: cover; }
.text { flex: 1; min-width: 0; }
.name, .label { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2;
  overflow: hidden; overflow-wrap: anywhere; }
.name { font-size: 68px; line-height: 1.15; font-weight: 700; letter-spacing: -0.02em; }
.label { margin-top: 14px; font-size: 38px; line-height: 1.3; font-weight: 500; color: #3c4c4a; }
.location { margin-top: 14px; font-size: 28px; line-height: 1.3; color: #5b6b69;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
/* One line: a skill that does not fit goes to the next, which is cut off whole */
.skills { margin-top: 28px; height: 50px; display: flex; flex-wrap: wrap; gap: 12px; overflow: hidden; }
.skills span { height: 50px; max-width: 100%; padding: 0 20px; border-radius: 25px; background: #eff5f3;
  font-size: 25px; line-height: 50px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
footer { display: flex; align-items: center; gap: 14px; font-size: 34px; font-weight: 700; }
footer small { margin-left: auto; font-size: 26px; font-weight: 400; color: #5b6b69; }
`;

/** An element with escaped text, or nothing without one. */
const line = (name: string, text: string) =>
  text ? `<div class="${name}">${escapeHtml(text)}</div>` : '';

/** What a card says of the skills: the skills in groups, not the groups. */
const skillsOf = ({ skillTags, skillGroups }: ResumeView): string[] =>
  [
    ...skillTags.map(({ text }) => text),
    ...skillGroups.flatMap(({ name, keywords }) =>
      keywords.length > 0 ? keywords.map(({ text }) => text) : [name],
    ),
  ].slice(0, SKILLS_MAX);

/**
 * The page a card is a picture of: who the resume is about, in short, and that
 * it is on cvkeeper. Contacts are never on it: messengers keep pictures.
 */
export function cardDocument(view: ResumeView): string {
  const { name, label, location, image } = view.basics;
  // The page has no network, so an https photo would leave a hole
  const photo = image?.startsWith('data:')
    ? `<img src="${escapeHtml(image)}" alt="">`
    : '';
  const skills = skillsOf(view)
    .map((skill) => `<span>${escapeHtml(skill)}</span>`)
    .join('');
  return `<!DOCTYPE html>
<html lang="${view.settings.language}">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; font-src *; img-src data:">
<style>${inline(fontCss('inter'), 'style')}</style>
<style>:root { --accent: ${view.settings.accentColor}; }${CSS}</style>
</head>
<body>
<main>${photo}<div class="text">${line('name', name)}${line('label', label)}${line('location', location)}${skills && `<div class="skills">${skills}</div>`}</div></main>
<footer>${LOGO}cvkeeper<small>cvkeeper.maxkab.com</small></footer>
</body>
</html>
`;
}
