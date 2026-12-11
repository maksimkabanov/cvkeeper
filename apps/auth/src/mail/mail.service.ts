import { Injectable, Logger } from '@nestjs/common';
import nodemailer, { Transporter } from 'nodemailer';

export type MailMessage = {
  to: string;
  subject: string;
  text: string;
};

/**
 * SMTP settings from the environment. `null` means SMTP is not configured:
 * allowed outside production, where mail is written to the log instead.
 */
export function readSmtpConfig(env: NodeJS.ProcessEnv = process.env) {
  const host = env.SMTP_HOST?.trim();
  if (!host) {
    if (env.NODE_ENV === 'production') {
      throw new Error(
        'Environment variable SMTP_HOST is required in production',
      );
    }
    return null;
  }

  const port = Number(env.SMTP_PORT || 587);
  if (!Number.isInteger(port) || port <= 0) {
    throw new Error(`SMTP_PORT must be a port number, got "${env.SMTP_PORT}"`);
  }

  const user = env.SMTP_USER?.trim();
  return {
    host,
    port,
    // Port 465 speaks TLS from the start; others upgrade with STARTTLS
    secure: env.SMTP_SECURE ? env.SMTP_SECURE === 'true' : port === 465,
    auth: user ? { user, pass: env.SMTP_PASS ?? '' } : undefined,
    from: env.MAIL_FROM?.trim() || `CVKeeper <no-reply@${host}>`,
  };
}

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly config = readSmtpConfig();
  private readonly transporter: Transporter | null = this.config
    ? nodemailer.createTransport({
        host: this.config.host,
        port: this.config.port,
        secure: this.config.secure,
        auth: this.config.auth,
      })
    : null;

  async send(message: MailMessage): Promise<void> {
    if (!this.transporter || !this.config) {
      this.logger.warn(
        `SMTP is not configured, mail not sent.\nTo: ${message.to}\nSubject: ${message.subject}\n\n${message.text}`,
      );
      return;
    }

    await this.transporter.sendMail({ from: this.config.from, ...message });
  }
}
