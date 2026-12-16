import { Injectable, Logger } from '@nestjs/common';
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
export class CodeMailService {
  constructor(
    private readonly emailCodes: EmailCodeService,
    private readonly mail: MailService,
  ) {}

  private readonly logger = new Logger(CodeMailService.name);

  /**
   * Issues a code and emails it. Within the resend cooldown nothing is sent
   * and the previous code stays valid. A mail failure is logged, not thrown,
   * so the response does not reveal whether the account exists; the user
   * can ask for the code again.
   */
  async sendCode(user: User, purpose: EmailCodePurpose) {
    const code = await this.emailCodes.issue(user.id, purpose);
    if (!code) return;

    try {
      await this.mail.send(
        codeEmail(user.email, purpose, code, EMAIL_CODE_TTL_MS / 60_000),
      );
    } catch (error) {
      this.logger.error(`Failed to send ${purpose} code`, error);
      reportError(error, { operation: 'send-mail' });
    }
  }
}
