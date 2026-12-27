import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { EntitlementsModule } from '../entitlements/entitlements.module';
import { ProductStepsModule } from '../product-steps/product-steps.module';
import { UsersModule } from '../users/users.module';
import { AccountErasure } from './account/account-erasure.service';
import { AccountService } from './account/account.service';
import { AdminController } from './admin/admin.controller';
import { AdminGuard } from './admin/admin.guard';
import { AdminService } from './admin/admin.service';
import { StepsService } from './admin/steps/steps.service';
import { AuthController } from './auth.controller';
import { CompanyAccountsController } from './company/company-accounts.controller';
import { CompanyAccountsService } from './company/company-accounts.service';
import { CompanyInvitationsController } from './company/company-invitations.controller';
import { CompanyInvitationsService } from './company/company-invitations.service';
import { BusinessRequestsController } from './business-requests/business-requests.controller';
import { BusinessRequestsService } from './business-requests/business-requests.service';
import { CaptchaService } from './captcha/captcha.service';
import { CleanupService } from './cleanup/cleanup.service';
import { FeedbackService } from './feedback/feedback.service';
import { GoogleClient } from './google/google.client';
import { GoogleController } from './google/google.controller';
import { GoogleSignInService } from './google/google-sign-in.service';
import { HealthController } from './health.controller';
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
import { SignInService } from './sign-in/sign-in.service';
import { TokenService } from './tokens/token.service';

@Module({
  imports: [
    JwtModule.register({}),
    CommonAuthModule,
    UsersModule,
    EntitlementsModule,
    ProductStepsModule,
  ],
  controllers: [
    AuthController,
    GoogleController,
    AdminController,
    PlanInvitationsController,
    BusinessRequestsController,
    CompanyAccountsController,
    CompanyInvitationsController,
    HealthController,
  ],
  providers: [
    AccountService,
    AccountErasure,
    CompanyAccountsService,
    CompanyInvitationsService,
    BusinessRequestsService,
    AdminGuard,
    AdminService,
    StepsService,
    AccountPlansService,
    PlanInvitationsService,
    PlanRequestsService,
    FeedbackService,
    CaptchaService,
    CleanupService,
    SignInService,
    GoogleClient,
    GoogleSignInService,
    PasswordResetService,
    TokenService,
    JwtRefreshStrategy,
    JwtRefreshGuard,
    EmailChangeService,
    EmailCodeService,
    CodeMailService,
    MailService,
  ],
})
export class AuthModule {}
