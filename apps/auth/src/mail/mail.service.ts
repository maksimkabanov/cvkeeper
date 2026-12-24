import { Injectable, Logger } from '@nestjs/common';
import nodemailer, { Transporter } from 'nodemailer';

export type MailMessage = {
  to: string;
  subject: string;
  /** The same message for programs that show no HTML. */
  text: string;
  html: string;
};

/**
 * The servers mail goes through; stored in `EmailCode.sentVia`. `RESEND` is
 * the mail service, trusted by inboxes but with a small daily quota; `OWN` is
 * the Postfix of the stack, without a quota but more often taken for spam.
 */
export const MailVia = {
  RESEND: 'RESEND',
  OWN: 'OWN',
} as const;
export type MailVia = (typeof MailVia)[keyof typeof MailVia];

/** Where the variables of each server start: `SMTP_HOST`, `OWN_SMTP_HOST`. */
const PREFIX: Record<MailVia, string> = { RESEND: '', OWN: 'OWN_' };

/**
 * SMTP settings of one server from the environment. `null` means it is not
 * configured: allowed outside production, where mail is written to the log
 * instead.
 */
export function readSmtpConfig(
  env: NodeJS.ProcessEnv = process.env,
  via: MailVia = MailVia.RESEND,
) {
  const name = (key: string) => `${PREFIX[via]}${key}`;
  const value = (key: string) => env[name(key)]?.trim();

  const host = value('SMTP_HOST');
  if (!host) {
    if (env.NODE_ENV === 'production') {
      throw new Error(
        `Environment variable ${name('SMTP_HOST')} is required in production`,
      );
    }
    return null;
  }

  const rawPort = value('SMTP_PORT');
  const port = Number(rawPort || 587);
  if (!Number.isInteger(port) || port <= 0) {
    throw new Error(
      `${name('SMTP_PORT')} must be a port number, got "${rawPort}"`,
    );
  }

  const secure = value('SMTP_SECURE');
  const user = value('SMTP_USER');
  return {
    host,
    port,
    // Port 465 speaks TLS from the start; others upgrade with STARTTLS
    secure: secure ? secure === 'true' : port === 465,
    auth: user ? { user, pass: env[name('SMTP_PASS')] ?? '' } : undefined,
    // Both servers send as the same address unless told otherwise
    from:
      value('MAIL_FROM') ||
      env.MAIL_FROM?.trim() ||
      `CVKeeper <no-reply@${host}>`,
  };
}

/**
 * How long a mail server may stay silent. The defaults of nodemailer are
 * minutes, and on a deploy `auth` waits for its mail: a mail that Resend fails
 * to take and the own server gets next must fit into `stop_grace_period` of
 * deploy/docker-compose.yml.
 */
export const SMTP_TIMEOUTS = {
  connectionTimeout: 10_000,
  greetingTimeout: 10_000,
  // Also the wait for the answer to a whole mail: too short sends it twice
  socketTimeout: 20_000,
};

type Server = {
  config: NonNullable<ReturnType<typeof readSmtpConfig>>;
  transporter: Transporter;
};

function connect(via: MailVia): Server | null {
  const config = readSmtpConfig(process.env, via);
  if (!config) return null;
  const transporter = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    auth: config.auth,
    ...SMTP_TIMEOUTS,
  });
  return { config, transporter };
}

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly servers: Record<MailVia, Server | null> = {
    RESEND: connect(MailVia.RESEND),
    OWN: connect(MailVia.OWN),
  };

  /** Sends through one server; throws what the server answered. */
  async send(message: MailMessage, via: MailVia): Promise<void> {
    const server = this.servers[via];
    if (!server) {
      this.logger.warn(
        `SMTP of ${via} is not configured, mail not sent.\nTo: ${message.to}\nSubject: ${message.subject}\n\n${message.text}`,
      );
      return;
    }

    await server.transporter.sendMail({ from: server.config.from, ...message });
  }
}
