import { Injectable, Logger, OnApplicationShutdown } from '@nestjs/common';
import { reportError } from '@repo/error-reporting';

import {
  EMAIL_CODE_TTL_MS,
  EmailCodePurpose,
  EmailCodeService,
} from '../email-codes/email-code.service';
import { ServiceLimitReachedException } from '../limit-reached';
import { codeEmail, emailChangedEmail } from './code-emails';
import { MailMessage, MailService } from './mail.service';
import type { ActiveUser } from '../users';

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
   * Refuses with 503 when the codes of the day are all sent. Call it before
   * looking the account up: the answer is then the same for every email.
   */
  async assertCodesLeftToday() {
    const availableAt = await this.emailCodes.codesOfAllAvailableAt();
    if (availableAt) throw new ServiceLimitReachedException(availableAt);
  }

  /**
   * Issues a code and emails it. Within the resend cooldown or over a daily
   * limit nothing is sent and the previous code stays valid. Does not wait for the mail server:
   * the time it takes would reveal that the account exists.
   */
  async sendCode(user: ActiveUser, purpose: EmailCodePurpose) {
    const code = await this.emailCodes.issue(user.id, purpose);
    if (!code) return;

    this.sendCodeTo(user.email, purpose, code);
  }

  /**
   * Issues an email change code and sends it to the new address. Returns
   * `false` when nothing is sent: within the resend cooldown or over a daily
   * limit.
   */
  async sendEmailChangeCode(
    userId: string,
    newEmail: string,
  ): Promise<boolean> {
    const purpose = EmailCodePurpose.CHANGE_EMAIL;
    const code = await this.emailCodes.issue(userId, purpose, newEmail);
    if (!code) return false;

    this.sendCodeTo(newEmail, purpose, code);
    return true;
  }

  /** Tells the old address that the account has moved to another one. */
  sendEmailChangedNotice(oldEmail: string) {
    this.sendInBackground(emailChangedEmail(oldEmail), 'email change notice');
  }

  /** Runs after the last request is answered: lets its mail go out. */
  async onApplicationShutdown() {
    await Promise.all(this.sending);
  }

  private sendCodeTo(email: string, purpose: EmailCodePurpose, code: string) {
    this.sendInBackground(
      codeEmail(email, purpose, code, EMAIL_CODE_TTL_MS / 60_000),
      `${purpose} code`,
    );
  }

  private sendInBackground(message: MailMessage, label: string) {
    const delivery = this.deliver(message, label);
    this.sending.add(delivery);
    void delivery.finally(() => this.sending.delete(delivery));
  }

  /** A mail failure is only logged and reported; the user can ask for the code again. */
  private async deliver(message: MailMessage, label: string) {
    try {
      await this.mail.send(message);
    } catch (error) {
      this.logger.error(`Failed to send ${label}`, error);
      reportError(error, { operation: 'send-mail' });
    }
  }
}
