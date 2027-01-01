import { Injectable, Logger, OnApplicationShutdown } from '@nestjs/common';
import { flushErrorReports, reportError } from '@repo/error-reporting';
import {
  EMAIL_CODE_TTL_MS,
  EmailCodePurpose,
  EmailCodeService,
} from '../email-codes/email-code.service';
import { ServiceLimitReachedException } from '../limit-reached';
import {
  type AdminNotice,
  adminNoticeEmail,
  codeEmail,
  companyInvitationEmail,
  emailChangedEmail,
} from './code-emails';
import type { MailLanguage } from './mail-language';
import { MailMessage, MailService, MailVia } from './mail.service';
import type { ActiveUser } from '../users';

/** After Resend fails, codes go through the own server for this long. */
export const RESEND_PAUSE_MS = 10 * 60 * 1000;
/** How long `register` waits for Resend before it tells to look in spam. */
export const RESEND_WAIT_MS = 10 * 1000;

/**
 * What became of a code: `sent` is false within the resend cooldown or over a
 * daily limit, when nothing goes out. `checkSpam` is true when the mail may
 * land in spam: it went, or may still go, through the own server.
 */
type CodeSent = { sent: boolean; checkSpam: boolean };

/** The server a delivery ended on, `null` when both failed. */
type Delivered = MailVia | null;

/**
 * Issues one-time email codes and mails them to the user. Only verification
 * codes go through Resend, while its quota lasts and it answers; the rest goes
 * through the own server, and so does a code Resend fails to take.
 */
@Injectable()
export class CodeMailService implements OnApplicationShutdown {
  constructor(
    private readonly emailCodes: EmailCodeService,
    private readonly mail: MailService,
  ) {}

  private readonly logger = new Logger(CodeMailService.name);
  private readonly sending = new Set<Promise<Delivered>>();
  /** Until when Resend is not asked, after it failed. */
  private resendPausedUntil = 0;

  /**
   * Refuses with 503 when the codes of the day are all sent. Call it before
   * looking the account up: the answer is then the same for every email.
   */
  async assertCodesLeftToday() {
    const availableAt = await this.emailCodes.codesOfAllAvailableAt();
    if (availableAt) throw new ServiceLimitReachedException(availableAt);
  }

  /**
   * Whether a verification code would go through the own server now. The same
   * for every email, so a public route may tell it.
   */
  async verificationCheckSpam(): Promise<boolean> {
    return (await this.viaFor(EmailCodePurpose.VERIFY_EMAIL)) === MailVia.OWN;
  }

  /**
   * Issues a code and emails it. Within the resend cooldown or over a daily
   * limit nothing is sent and the previous code stays valid.
   *
   * Does not wait for the mail server unless `wait` is set: the time it takes
   * would reveal that the account exists. With `wait`, `checkSpam` also tells
   * whether Resend failed and the own server took the code instead.
   */
  async sendCode(
    user: ActiveUser,
    purpose: EmailCodePurpose,
    language: MailLanguage,
    { wait = false } = {},
  ): Promise<CodeSent> {
    const via = await this.viaFor(purpose);
    const code = await this.emailCodes.issue(user, purpose, {
      sentVia: via,
    });
    if (!code) return { sent: false, checkSpam: via === MailVia.OWN };

    const delivery = this.sendCodeTo(user.email, purpose, language, code, via);
    if (!wait || via === MailVia.OWN) {
      return { sent: true, checkSpam: via === MailVia.OWN };
    }
    const delivered = await Promise.race([
      delivery,
      new Promise<'waiting'>((resolve) =>
        setTimeout(() => resolve('waiting'), RESEND_WAIT_MS).unref(),
      ),
    ]);
    return { sent: true, checkSpam: delivered !== MailVia.RESEND };
  }

  /**
   * Issues an email change code and sends it to the new address, through the
   * own server. Returns `false` when nothing is sent: within the resend
   * cooldown, over a daily limit or when the account has just changed.
   */
  async sendEmailChangeCode(
    user: ActiveUser,
    newEmail: string,
    language: MailLanguage,
  ): Promise<boolean> {
    const purpose = EmailCodePurpose.CHANGE_EMAIL;
    const code = await this.emailCodes.issue(user, purpose, {
      sentVia: MailVia.OWN,
      newEmail,
    });
    if (!code) return false;
    void this.sendCodeTo(newEmail, purpose, language, code, MailVia.OWN);
    return true;
  }

  /** Tells the old address that the account has moved to another one. */
  sendEmailChangedNotice(oldEmail: string, language: MailLanguage) {
    void this.sendInBackground(
      emailChangedEmail(oldEmail, language),
      'email change notice',
      MailVia.OWN,
    );
  }

  /** Invites a person to an account of a company, see `companyInvitationEmail`. */
  sendCompanyInvitation(email: string, code: string, language: MailLanguage) {
    void this.sendInBackground(
      companyInvitationEmail(email, language, code),
      'company invitation',
      MailVia.OWN,
    );
  }

  /** Tells us that something new waits in the admin pages, see `adminNoticeEmail`. */
  sendAdminNotice(notice: AdminNotice) {
    void this.sendInBackground(
      adminNoticeEmail(notice),
      `${notice} notice`,
      MailVia.OWN,
    );
  }

  /** Runs after the last request is answered: lets its mail go out. */
  async onApplicationShutdown() {
    await Promise.all(this.sending);
    // The process ends right after the hooks
    await flushErrorReports();
  }

  /**
   * Resend only for verification codes, while it has codes left today and
   * did not fail in the last minutes.
   */
  private async viaFor(purpose: EmailCodePurpose): Promise<MailVia> {
    if (
      purpose === EmailCodePurpose.VERIFY_EMAIL &&
      Date.now() >= this.resendPausedUntil &&
      (await this.emailCodes.resendCodesLeft())
    ) {
      return MailVia.RESEND;
    }
    return MailVia.OWN;
  }

  private sendCodeTo(
    email: string,
    purpose: EmailCodePurpose,
    language: MailLanguage,
    code: string,
    via: MailVia,
  ) {
    return this.sendInBackground(
      codeEmail(email, purpose, language, code, EMAIL_CODE_TTL_MS / 60_000),
      `${purpose} code`,
      via,
    );
  }

  private sendInBackground(message: MailMessage, label: string, via: MailVia) {
    const delivery = this.deliver(message, label, via);
    this.sending.add(delivery);
    void delivery.finally(() => this.sending.delete(delivery));
    return delivery;
  }

  /**
   * Never throws. A mail Resend refuses goes through the own server; a failure
   * of the own server is only logged and reported, and the user can ask for
   * the code again.
   */
  private async deliver(
    message: MailMessage,
    label: string,
    via: MailVia,
  ): Promise<Delivered> {
    try {
      await this.mail.send(message, via);
      return via;
    } catch (error) {
      if (via === MailVia.RESEND) {
        this.resendPausedUntil = Date.now() + RESEND_PAUSE_MS;
        this.logger.error(
          `Resend failed to take ${label}, sending through the own server`,
          error,
        );
        reportError(error, { operation: 'send-mail-resend' });
        return this.deliver(message, label, MailVia.OWN);
      }
      this.logger.error(`Failed to send ${label}`, error);
      reportError(error, { operation: 'send-mail' });
      return null;
    }
  }
}
