import { JwtService } from '@nestjs/jwt';

import { EmailCodeService } from '../src/email-codes/email-code.service';
import { CodeMailService } from '../src/mail/code-mail.service';
import { MailService } from '../src/mail/mail.service';
import { PasswordResetService } from '../src/password-reset/password-reset.service';
import { PrismaService } from '../src/prisma.service';
import { SignInService } from '../src/sign-in/sign-in.service';
import { TokenService } from '../src/tokens/token.service';

/**
 * Wires the auth services together by hand, the way `AppModule` does, over
 * the given (usually fake) dependencies. Test helper: imported only by
 * `*.spec.ts`.
 */
export function createAuthServices(deps: {
  prisma: PrismaService;
  emailCodes: EmailCodeService;
  mail: MailService;
}) {
  const { prisma, emailCodes, mail } = deps;
  const tokens = new TokenService(prisma, new JwtService({}));
  const codeMail = new CodeMailService(emailCodes, mail);
  return {
    tokens,
    signIn: new SignInService(prisma, tokens, emailCodes, codeMail),
    passwordReset: new PasswordResetService(
      prisma,
      tokens,
      emailCodes,
      codeMail,
    ),
  };
}
