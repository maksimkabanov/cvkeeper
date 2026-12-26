import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AccountDeliveryService } from './account/account-delivery.service';
import { AccountService } from './account/account.service';
import { AdminController } from './admin/admin.controller';
import { AdminGuard } from './admin/admin.guard';
import { AdminService } from './admin/admin.service';
import { StepsService } from './admin/steps/steps.service';
import { AuthController } from './app.controller';
import { CompanyAccountsController } from './company/company-accounts.controller';
import { CompanyAccountsService } from './company/company-accounts.service';
import { CompanyInvitationsController } from './company/company-invitations.controller';
import { CompanyInvitationsService } from './company/company-invitations.service';
import { CompanyTurnsService } from './company/company-turns.service';
import { CompanyMembershipsService } from './company/company-memberships.service';
import { BusinessRequestsController } from './business-requests/business-requests.controller';
import { BusinessRequestsService } from './business-requests/business-requests.service';
import { CaptchaService } from './captcha/captcha.service';
import { CleanupService } from './cleanup/cleanup.service';
import { FeedbackService } from './feedback/feedback.service';
import { HealthController } from './health.controller';
import { InternalApiService } from './internal-api.service';
import { PrismaService } from './prisma.service';
import { CommonAuthModule } from '@repo/common-auth';
import { JwtRefreshGuard, JwtRefreshStrategy } from './jwt-refresh.strategy';
import { EmailChangeService } from './email-change/email-change.service';
import { EmailCodeService } from './email-codes/email-code.service';
import { CodeMailService } from './mail/code-mail.service';
import { MailService } from './mail/mail.service';
import { PasswordResetService } from './password-reset/password-reset.service';
import { AccountPlansService } from './plans/account-plans.service';
import { PlanInvitationsController } from './plans/plan-invitations.controller';
import { PlanInvitationsService } from './plans/plan-invitations.service';
import { PlanRequestsService } from './plans/plan-requests.service';
import { PlansDeliveryService } from './plans/plans-delivery.service';
import { RateLimitModule } from './rate-limits';
import { SignInService } from './sign-in/sign-in.service';
import { TokenService } from './tokens/token.service';

@Module({
  imports: [JwtModule.register({}), CommonAuthModule, RateLimitModule],
  controllers: [
    AuthController,
    AdminController,
    PlanInvitationsController,
    BusinessRequestsController,
    CompanyAccountsController,
    CompanyInvitationsController,
    HealthController,
  ],
  providers: [
    AccountService,
    AccountDeliveryService,
    CompanyAccountsService,
    CompanyInvitationsService,
    CompanyTurnsService,
    CompanyMembershipsService,
    BusinessRequestsService,
    AdminGuard,
    AdminService,
    StepsService,
    InternalApiService,
    AccountPlansService,
    PlansDeliveryService,
    PlanInvitationsService,
    PlanRequestsService,
    FeedbackService,
    CaptchaService,
    CleanupService,
    SignInService,
    PasswordResetService,
    TokenService,
    PrismaService,
    JwtRefreshStrategy,
    JwtRefreshGuard,
    EmailChangeService,
    EmailCodeService,
    CodeMailService,
    MailService,
  ],
})
export class AppModule {}
