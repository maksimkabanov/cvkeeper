import { Injectable, Logger, OnApplicationShutdown } from '@nestjs/common';
import { reportError } from '@repo/error-reporting';

import {
  EMAIL_CODE_TTL_MS,
  EmailCodePurpose,
  EmailCodeService,
} from '../email-codes/email-code.service';
import { User } from '../generated/client';
import { codeEmail } from './code-emails';
import { MailService } from './mail.service';

/** Issues one-time email codes and mails them to the user. */
@Injectable()
export class CodeMailService implements OnApplicationShutdown {
  constructor(
    private readonly emailCodes: EmailCodeService,
    private readonly mail: MailService,
  ) {}

  private readonly logger = new Logger(CodeMailService.name);
  private readonly sending = new Set<Promise<void>>();

  /**
   * Issues a code and emails it. Within the resend cooldown nothing is sent
   * and the previous code stays valid. Does not wait for the mail server:
   * the time it takes would reveal that the account exists.
   */
  async sendCode(user: User, purpose: EmailCodePurpose) {
    const code = await this.emailCodes.issue(user.id, purpose);
    if (!code) return;

    const delivery = this.deliver(user.email, purpose, code);
    this.sending.add(delivery);
    void delivery.finally(() => this.sending.delete(delivery));
  }

  /** Runs after the last request is answered: lets its mail go out. */
  async onApplicationShutdown() {
    await Promise.all(this.sending);
  }

  /** A mail failure is only logged and reported; the user can ask for the code again. */
  private async deliver(
    email: string,
    purpose: EmailCodePurpose,
    code: string,
  ) {
    try {
      await this.mail.send(
        codeEmail(email, purpose, code, EMAIL_CODE_TTL_MS / 60_000),
      );
    } catch (error) {
      this.logger.error(`Failed to send ${purpose} code`, error);
      reportError(error, { operation: 'send-mail' });
    }
  }
}
