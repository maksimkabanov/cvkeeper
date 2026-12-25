import { EmailCodePurpose } from '../email-codes/email-code.service';
import {
  type EmailBlock,
  layoutHtml,
  layoutText,
  SITE_URL,
  workplaceUrl,
} from './email-layout';
import { EMAIL_TEXTS } from './email-texts';
import type { MailLanguage } from './mail-language';
import { MailMessage } from './mail.service';

/** The email that carries a one-time code. The subject shows on locked screens, so it does not hold the code. */
export function codeEmail(
  to: string,
  purpose: EmailCodePurpose,
  language: MailLanguage,
  code: string,
  ttlMinutes: number,
): MailMessage {
  const { codes, expires } = EMAIL_TEXTS[language];
  const { subject, title, intro, outro } = codes[purpose];
  const blocks: EmailBlock[] = [
    { type: 'text', text: intro },
    { type: 'code', code },
    { type: 'text', text: expires(ttlMinutes) },
    { type: 'note', text: outro },
  ];
  return {
    to,
    subject,
    text: layoutText(blocks),
    html: layoutHtml(language, title, blocks),
  };
}

/** Tells the old address that the account has moved to another one. */
export function emailChangedEmail(
  to: string,
  language: MailLanguage,
): MailMessage {
  const { subject, title, intro, outro, link } = EMAIL_TEXTS[language].changed;
  const blocks: EmailBlock[] = [
    { type: 'text', text: intro },
    {
      type: 'link',
      before: outro,
      text: link,
      url: `${SITE_URL}/${language}/privacy`,
    },
  ];
  return {
    to,
    subject,
    text: layoutText(blocks),
    html: layoutHtml(language, title, blocks),
  };
}

/**
 * Invites a person to an account of a company. It does not say which company:
 * its name is a user's text, and the page of the link shows it. The code comes
 * after `#`, which no server on the way sees or logs.
 */
export function companyInvitationEmail(
  to: string,
  language: MailLanguage,
  code: string,
): MailMessage {
  const { subject, title, intro, open, outro } =
    EMAIL_TEXTS[language].companyInvitation;
  const blocks: EmailBlock[] = [
    { type: 'text', text: intro },
    { type: 'button', text: open, url: workplaceUrl(`/join#${code}`) },
    { type: 'note', text: outro },
  ];
  return {
    to,
    subject,
    text: layoutText(blocks),
    html: layoutHtml(language, title, blocks),
  };
}
