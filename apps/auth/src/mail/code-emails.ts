import { EmailCodePurpose } from '../email-codes/email-code.service';
import { MailMessage } from './mail.service';

const TEMPLATES: Record<
  EmailCodePurpose,
  { subject: string; intro: string; outro: string }
> = {
  VERIFY_EMAIL: {
    subject: 'Your CVKeeper verification code',
    intro: 'Use this code to confirm your email address:',
    outro: 'If you did not sign up for CVKeeper, ignore this email.',
  },
  RESET_PASSWORD: {
    subject: 'Your CVKeeper password reset code',
    intro: 'Use this code to set a new password:',
    outro:
      'If you did not ask to reset your password, ignore this email: your password stays the same.',
  },
  CHANGE_EMAIL: {
    subject: 'Your CVKeeper email change code',
    intro: 'Use this code to make this the email address of your account:',
    outro:
      'If you did not ask to change your email, ignore this email: nothing changes without the code.',
  },
};

/** The email that carries a one-time code. */
export function codeEmail(
  to: string,
  purpose: EmailCodePurpose,
  code: string,
  ttlMinutes: number,
): MailMessage {
  const { subject, intro, outro } = TEMPLATES[purpose];
  return {
    to,
    subject,
    text: `${intro}\n\n${code}\n\nThe code expires in ${ttlMinutes} minutes.\n\n${outro}\n`,
  };
}

/** Tells the old address that the account has moved to another one. */
export function emailChangedEmail(to: string): MailMessage {
  return {
    to,
    subject: 'Your CVKeeper email address was changed',
    text: 'Your CVKeeper account now uses another email address. Sign in with the new one; this address no longer works.\n\nIf this was not you, contact us at once: our address is in the privacy policy on the site.\n',
  };
}
