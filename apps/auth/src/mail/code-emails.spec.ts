import { EmailCodePurpose } from '../email-codes/email-code.service';
import { codeEmail, emailChangedEmail } from './code-emails';
import { MAIL_LANGUAGES } from './mail-language';

/** How each language names a code: what mail programs look for near the digits. */
const CODE_WORD = {
  en: 'code',
  es: 'código',
  fr: 'code',
  pt: 'código',
  ru: 'код',
};

/** What a reader sees of the HTML, one line for each piece. */
const visible = (html: string) =>
  html
    .slice(html.indexOf('<body'))
    .replace(/<[^>]*>/g, '\n')
    .split('\n')
    .filter((line) => line.trim());

describe.each(MAIL_LANGUAGES)('emails in %s', (language) => {
  it.each(Object.values(EmailCodePurpose))(
    'keeps the %s code easy to find for autofill',
    (purpose) => {
      const mail = codeEmail('a@example.com', purpose, language, '042517', 15);
      const lines = visible(mail.html);
      const at = lines.indexOf('042517');

      // One piece of text, right after the sentence that calls it a code
      expect(at).toBeGreaterThan(0);
      expect(lines[at - 1].toLowerCase()).toContain(CODE_WORD[language]);
      expect(lines[at + 1]).toContain('15');
      expect(mail.text.split('\n')).toContain('042517');
      // No other number, not even in the markup, can be taken for the code
      expect(mail.html.match(/\d{6,}/g)).toEqual(['042517']);
      expect(mail.text.match(/\d{6,}/g)).toEqual(['042517']);
      expect(mail.subject).not.toMatch(/\d/);
    },
  );

  it('links the page with our address when the email changed', () => {
    const mail = emailChangedEmail('a@example.com', language);
    const url = `https://cvkeeper.maxkab.com/${language}/privacy`;

    expect(mail.html).toContain(`href="${url}"`);
    expect(mail.text).toContain(url);
  });

  it('takes pictures only from the site', () => {
    const { html } = emailChangedEmail('a@example.com', language);
    const sources = [...html.matchAll(/src="([^"]*)"/g)].map(([, src]) => src);

    expect(sources).toEqual(['https://cvkeeper.maxkab.com/apple-icon.png']);
  });
});
