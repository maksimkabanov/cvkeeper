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
