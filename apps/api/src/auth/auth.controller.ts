import {
  Controller,
  Post,
  Body,
  HttpCode,
  HttpStatus,
  Res,
  Req,
  UseGuards,
  Get,
} from '@nestjs/common';
import type express from 'express';
import {
  ApiBody,
  ApiExtraModels,
  ApiOperation,
  ApiResponse,
  ApiTags,
  getSchemaPath,
} from '@nestjs/swagger';
import { AccountService } from './account/account.service';
import { HoldErrors, HoldEveryAnswer } from './answer-time-floor';
import { LimitReachedDto, ServiceLimitReachedDto } from './limit-reached';
import { CaptchaService } from './captcha/captcha.service';
import {
  AccountDeactivatedDto,
  CaptchaConfigDto,
  CurrentAccountDto,
  ChangeEmailDto,
  ChangePasswordDto,
  ConfirmEmailChangeDto,
  DeleteAccountDto,
  DisconnectGoogleDto,
  EmailDto,
  LoginDto,
  LoginResult,
  RegisterDto,
  RegisterResult,
  SignInOptionsDto,
  CodeSentDto,
  EmailNotVerifiedDto,
  ResetPasswordDto,
  SuccessResponseDto,
  VerifyEmailDto,
} from './dto/auth.dto';
import {
  CurrentUserId,
  CurrentUser,
  CommonJwtAuthGuard,
} from '@repo/common-auth';
import { EmailChangeService } from './email-change/email-change.service';
import { type MailLanguage, RequestLanguage } from './mail/mail-language';
import { AddFeedbackDto } from './feedback/feedback.dto';
import { FeedbackService } from './feedback/feedback.service';
import { GoogleClient } from './google/google.client';
import { JwtRefreshGuard } from './jwt-refresh.strategy';
import { authCookieOptions, sendSession } from './auth-cookies';
import { CredentialRateLimit, MailRateLimit } from './rate-limits';
import { SeenPlanDto } from './plans/account-plans.dto';
import { AccountPlansService } from './plans/account-plans.service';
import { AddPlanRequestDto, PlanOffersDto } from './plans/plan-requests.dto';
import { WrongPlanKindDto } from './plans/plan-kind';
import { PlanRequestsService } from './plans/plan-requests.service';
import { PasswordResetService } from './password-reset/password-reset.service';
import { SignInService } from './sign-in/sign-in.service';
import { TokenService } from './tokens/token.service';
import { type CurrentAccount } from './types';

@ApiTags('auth')
@ApiExtraModels(EmailNotVerifiedDto, AccountDeactivatedDto)
@Controller('api/auth')
export class AuthController {
  constructor(
    private readonly signIn: SignInService,
    private readonly passwordReset: PasswordResetService,
    private readonly tokenService: TokenService,
    private readonly account: AccountService,
    private readonly emailChange: EmailChangeService,
    private readonly captcha: CaptchaService,
    private readonly planRequests: PlanRequestsService,
    private readonly plans: AccountPlansService,
    private readonly feedback: FeedbackService,
    private readonly google: GoogleClient,
  ) {}

  @Post('login')
  @CredentialRateLimit()
  @HoldErrors()
  @HttpCode(HttpStatus.OK) // Change the status code to 200 OK for successful login
  @ApiBody({ type: LoginDto })
  @ApiOperation({ summary: 'User authentication' })
  @ApiResponse({
    status: 200,
    description: 'Successfully authenticated',
    type: LoginResult,
  })
  @ApiResponse({ status: 400, description: 'Bad Request' })
  @ApiResponse({ status: 401, description: 'Invalid credentials' })
  @ApiResponse({
    status: 403,
    description:
      'Email is not verified; a new verification code is sent (at most once a minute and ten times a day). Or the company of the account has deactivated it (`ACCOUNT_DEACTIVATED`)',
    schema: {
      oneOf: [
        { $ref: getSchemaPath(EmailNotVerifiedDto) },
        { $ref: getSchemaPath(AccountDeactivatedDto) },
      ],
    },
  })
  @ApiResponse({
    status: 503,
    description:
      'Email is not verified and all email codes of the day are sent (`SERVICE_LIMIT_REACHED`)',
    type: ServiceLimitReachedDto,
  })
  @ApiResponse({ status: 500, description: 'Internal Server Error' })
  async login(
    @Res({ passthrough: true }) res: express.Response,
    @Body() loginDto: LoginDto,
    @RequestLanguage() language: MailLanguage,
  ) {
    const session = await this.signIn.login(loginDto, language);
    return sendSession(res, session);
  }

  @Get('captcha')
  @ApiOperation({ summary: 'Public settings of the sign-up captcha' })
  @ApiResponse({ status: 200, type: CaptchaConfigDto })
  captchaConfig(): CaptchaConfigDto {
    return { siteKey: this.captcha.siteKey };
  }

  @Get('sign-in-options')
  @ApiOperation({ summary: 'Ways to sign in besides the email and password' })
  @ApiResponse({ status: 200, type: SignInOptionsDto })
  signInOptions(): SignInOptionsDto {
    return { google: this.google.enabled };
  }

  @Post('register')
  @MailRateLimit()
  @ApiBody({ type: RegisterDto })
  @ApiOperation({
    summary: 'User registration',
    description:
      'Creates an account and emails a verification code. Sign-in happens on verify-email.',
  })
  @ApiResponse({
    status: 201,
    description: 'User registered, verification code sent',
    type: RegisterResult,
  })
  @ApiResponse({ status: 403, description: 'Captcha check failed' })
  @ApiResponse({ status: 409, description: 'Email already registered' })
  @ApiResponse({
    status: 503,
    description:
      'All email codes of the day are sent (`SERVICE_LIMIT_REACHED`)',
    type: ServiceLimitReachedDto,
  })
  async register(
    @Body() registerDto: RegisterDto,
    @RequestLanguage() language: MailLanguage,
  ): Promise<RegisterResult> {
    // First, so a bot learns nothing about the email and triggers no mail
    await this.captcha.verify(registerDto.captchaToken);
    return this.signIn.register(registerDto, language);
  }

  @Post('verify-email')
  @CredentialRateLimit()
  @HoldErrors()
  @HttpCode(HttpStatus.OK)
  @ApiBody({ type: VerifyEmailDto })
  @ApiOperation({ summary: 'Confirm the email with a code and sign in' })
  @ApiResponse({ status: 200, description: 'Signed in', type: LoginResult })
  @ApiResponse({ status: 400, description: 'Invalid or expired code' })
  async verifyEmail(
    @Res({ passthrough: true }) res: express.Response,
    @Body() dto: VerifyEmailDto,
  ) {
    const session = await this.signIn.verifyEmail(dto);
    return sendSession(res, session);
  }

  @Post('resend-verification')
  @MailRateLimit()
  @HoldEveryAnswer()
  @HttpCode(HttpStatus.OK)
  @ApiBody({ type: EmailDto })
  @ApiOperation({
    summary: 'Send a new email verification code',
    description:
      'Always answers success, whether or not the account exists. At most one code a minute and ten a day.',
  })
  @ApiResponse({ status: 200, type: CodeSentDto })
  @ApiResponse({
    status: 503,
    description:
      'All email codes of the day are sent (`SERVICE_LIMIT_REACHED`)',
    type: ServiceLimitReachedDto,
  })
  async resendVerification(
    @Body() dto: EmailDto,
    @RequestLanguage() language: MailLanguage,
  ): Promise<CodeSentDto> {
    return this.signIn.resendVerification(dto.email, language);
  }

  @Post('forgot-password')
  @MailRateLimit()
  @HoldEveryAnswer()
  @HttpCode(HttpStatus.OK)
  @ApiBody({ type: EmailDto })
  @ApiOperation({
    summary: 'Send a password reset code',
    description:
      'Always answers success, whether or not the account exists. At most one code a minute and ten a day.',
  })
  @ApiResponse({ status: 200, type: CodeSentDto })
  @ApiResponse({
    status: 503,
    description:
      'All email codes of the day are sent (`SERVICE_LIMIT_REACHED`)',
    type: ServiceLimitReachedDto,
  })
  async forgotPassword(
    @Body() dto: EmailDto,
    @RequestLanguage() language: MailLanguage,
  ): Promise<CodeSentDto> {
    return this.passwordReset.forgotPassword(dto.email, language);
  }

  @Post('reset-password')
  @CredentialRateLimit()
  @HoldErrors()
  @HttpCode(HttpStatus.OK)
  @ApiBody({ type: ResetPasswordDto })
  @ApiOperation({
    summary: 'Set a new password with a reset code',
    description: 'Signs the user out on every device.',
  })
  @ApiResponse({ status: 200, type: SuccessResponseDto })
  @ApiResponse({ status: 400, description: 'Invalid or expired code' })
  async resetPassword(
    @Body() dto: ResetPasswordDto,
  ): Promise<SuccessResponseDto> {
    return this.passwordReset.resetPassword(dto);
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'User logout' })
  async logout(
    @Res({ passthrough: true }) res: express.Response,
    @Req() req: express.Request,
  ) {
    const cookies = req.cookies as
      Record<string, string | undefined> | undefined;
    const refreshToken = cookies?.refresh_token;
    res.clearCookie('access_token', authCookieOptions());
    res.clearCookie('refresh_token', authCookieOptions());
    if (refreshToken) {
      return this.tokenService.logout(refreshToken);
    }
    return { success: true };
  }

  @Post('change-password')
  @UseGuards(CommonJwtAuthGuard)
  @CredentialRateLimit()
  @HttpCode(HttpStatus.OK)
  @ApiBody({ type: ChangePasswordDto })
  @ApiOperation({
    summary: 'Set a new password, confirmed with the current one',
    description:
      'Signs the user out on every other device and sets new cookies on this one.',
  })
  @ApiResponse({
    status: 200,
    description: 'Password changed, new cookies set',
    type: LoginResult,
  })
  @ApiResponse({ status: 401, description: 'Not signed in' })
  @ApiResponse({ status: 403, description: 'Wrong current password' })
  async changePassword(
    @Res({ passthrough: true }) res: express.Response,
    @Req() req: express.Request,
    @CurrentUserId() userId: string,
    @Body() dto: ChangePasswordDto,
  ): Promise<LoginResult> {
    const cookies = req.cookies as
      Record<string, string | undefined> | undefined;
    const session = await this.account.changePassword(
      userId,
      dto.currentPassword,
      dto.newPassword,
      cookies?.refresh_token,
    );
    return sendSession(res, session);
  }

  @Post('disconnect-google')
  @UseGuards(CommonJwtAuthGuard)
  @CredentialRateLimit()
  @HttpCode(HttpStatus.OK)
  @ApiBody({ type: DisconnectGoogleDto })
  @ApiOperation({
    summary: 'Stop signing in to the account with Google',
    description:
      'Signs the user out on every other device and sets new cookies on this one. An account without a password sets one first.',
  })
  @ApiResponse({
    status: 200,
    description: 'Disconnected, new cookies set',
    type: LoginResult,
  })
  @ApiResponse({ status: 401, description: 'Not signed in' })
  @ApiResponse({ status: 403, description: 'Wrong current password' })
  async disconnectGoogle(
    @Res({ passthrough: true }) res: express.Response,
    @Req() req: express.Request,
    @CurrentUserId() userId: string,
    @Body() dto: DisconnectGoogleDto,
  ): Promise<LoginResult> {
    const cookies = req.cookies as
      Record<string, string | undefined> | undefined;
    const session = await this.account.disconnectGoogle(
      userId,
      dto.currentPassword,
      cookies?.refresh_token,
    );
    return sendSession(res, session);
  }

  @Post('change-email')
  @UseGuards(CommonJwtAuthGuard)
  @MailRateLimit()
  @HttpCode(HttpStatus.OK)
  @ApiBody({ type: ChangeEmailDto })
  @ApiOperation({
    summary: 'Send a code to a new email of the account',
    description:
      'The email changes only with confirm-email-change, at most once in 30 days. At most one code a minute and ten a day.',
  })
  @ApiResponse({ status: 200, type: CodeSentDto })
  @ApiResponse({
    status: 400,
    description: 'Not an email, or already the email of the account',
  })
  @ApiResponse({ status: 401, description: 'Not signed in' })
  @ApiResponse({
    status: 403,
    description:
      'Wrong current password, or a company chose the email (`COMPANY_ACCOUNT`)',
  })
  @ApiResponse({ status: 409, description: 'Email already registered' })
  @ApiResponse({
    status: 429,
    description:
      'Within a minute of the last code (no body code), or over a limit of the account (`LIMIT_REACHED`: `emailCodes` a day, `emailChanges` in 30 days)',
    type: LimitReachedDto,
  })
  @ApiResponse({
    status: 503,
    description:
      'All email codes of the day are sent (`SERVICE_LIMIT_REACHED`)',
    type: ServiceLimitReachedDto,
  })
  async changeEmail(
    @CurrentUserId() userId: string,
    @Body() dto: ChangeEmailDto,
    @RequestLanguage() language: MailLanguage,
  ): Promise<CodeSentDto> {
    await this.emailChange.requestChange(
      userId,
      dto.newEmail,
      dto.currentPassword,
      language,
    );
    // The own server sends every email change code
    return { success: true, checkSpam: true };
  }

  @Post('confirm-email-change')
  @UseGuards(CommonJwtAuthGuard)
  @CredentialRateLimit()
  @HttpCode(HttpStatus.OK)
  @ApiBody({ type: ConfirmEmailChangeDto })
  @ApiOperation({
    summary: 'Change the email with the code sent to the new one',
    description:
      'Signs the user out on every other device and sets new cookies on this one.',
  })
  @ApiResponse({
    status: 200,
    description: 'Email changed, new cookies set',
    type: LoginResult,
  })
  @ApiResponse({ status: 400, description: 'Invalid or expired code' })
  @ApiResponse({ status: 401, description: 'Not signed in' })
  @ApiResponse({
    status: 403,
    description: 'A company chose the email (`COMPANY_ACCOUNT`)',
  })
  @ApiResponse({ status: 409, description: 'Email already registered' })
  @ApiResponse({
    status: 429,
    description: 'The email changed less than 30 days ago (`LIMIT_REACHED`)',
    type: LimitReachedDto,
  })
  async confirmEmailChange(
    @Res({ passthrough: true }) res: express.Response,
    @Req() req: express.Request,
    @CurrentUserId() userId: string,
    @Body() dto: ConfirmEmailChangeDto,
    @RequestLanguage() language: MailLanguage,
  ): Promise<LoginResult> {
    const cookies = req.cookies as
      Record<string, string | undefined> | undefined;
    const session = await this.emailChange.confirmChange(
      userId,
      dto.code,
      language,
      cookies?.refresh_token,
    );
    return sendSession(res, session);
  }

  @Post('delete-account')
  @UseGuards(CommonJwtAuthGuard)
  @CredentialRateLimit()
  @HttpCode(HttpStatus.OK)
  @ApiBody({ type: DeleteAccountDto })
  @ApiOperation({
    summary: 'Delete the account and all data of the user',
    description:
      'Takes effect at once and cannot be undone. Signs the user out on every device.',
  })
  @ApiResponse({ status: 200, type: SuccessResponseDto })
  @ApiResponse({ status: 401, description: 'Not signed in' })
  @ApiResponse({
    status: 403,
    description:
      'Wrong password, or the account belongs to a company (`COMPANY_ACCOUNT`), which alone may delete it',
  })
  async deleteAccount(
    @Res({ passthrough: true }) res: express.Response,
    @CurrentUserId() userId: string,
    @Body() dto: DeleteAccountDto,
  ): Promise<SuccessResponseDto> {
    await this.account.deleteAccount(userId, dto.password);
    res.clearCookie('access_token', authCookieOptions());
    res.clearCookie('refresh_token', authCookieOptions());
    return { success: true };
  }

  @UseGuards(JwtRefreshGuard)
  @Post('refresh')
  @ApiOperation({
    summary: 'Rotate the refresh token and issue a new access token',
  })
  @ApiResponse({
    status: 201,
    description: 'New cookies set',
    type: LoginResult,
  })
  @ApiResponse({ status: 401, description: 'Invalid or expired refresh token' })
  async refresh(
    @Res({ passthrough: true }) res: express.Response,
    @CurrentUserId() userId: string,
    @CurrentUser('refreshToken') refreshToken: string,
  ) {
    const session = await this.tokenService.refresh(userId, refreshToken);
    return sendSession(res, session);
  }

  @UseGuards(CommonJwtAuthGuard)
  @Get('me')
  @ApiOperation({ summary: 'The account of the session' })
  @ApiResponse({ status: 200, type: CurrentAccountDto })
  @ApiResponse({ status: 401, description: 'Not signed in' })
  me(@CurrentUserId() userId: string): Promise<CurrentAccount> {
    return this.signIn.me(userId);
  }

  @UseGuards(CommonJwtAuthGuard)
  @Post('seen-plan')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBody({ type: SeenPlanDto })
  @ApiOperation({
    summary: 'The person has read about a plan they were given',
    description: '`newPlans` of the account names it no more.',
  })
  @ApiResponse({ status: 204, description: 'Kept' })
  @ApiResponse({ status: 401, description: 'Not signed in' })
  @ApiResponse({ status: 404, description: 'The account is deleted' })
  seenPlan(
    @CurrentUserId() userId: string,
    @Body() dto: SeenPlanDto,
  ): Promise<void> {
    return this.plans.markSeen(userId, dto);
  }

  @UseGuards(CommonJwtAuthGuard)
  @Get('plan-requests')
  @ApiOperation({
    summary: 'The paid plans, and which of them the user has asked for',
  })
  @ApiResponse({ status: 200, type: PlanOffersDto })
  @ApiResponse({ status: 401, description: 'Not signed in' })
  planOffers(@CurrentUserId() userId: string): Promise<PlanOffersDto> {
    return this.planRequests.offers(userId);
  }

  @UseGuards(CommonJwtAuthGuard)
  @Post('plan-requests')
  @HttpCode(HttpStatus.OK)
  @ApiBody({ type: AddPlanRequestDto })
  @ApiOperation({
    summary: 'Ask for a paid plan',
    description:
      'No plan is on sale yet: this charges nothing and changes no limit. Asking for the same plan again changes nothing.',
  })
  @ApiResponse({ status: 200, type: PlanOffersDto })
  @ApiResponse({ status: 401, description: 'Not signed in' })
  @ApiResponse({
    status: 409,
    type: WrongPlanKindDto,
    description: 'A plan of a company, and the account has none',
  })
  @ApiResponse({ status: 503, description: 'Not kept; try again' })
  requestPlan(
    @CurrentUserId() userId: string,
    @Body() dto: AddPlanRequestDto,
  ): Promise<PlanOffersDto> {
    return this.planRequests.add(userId, dto);
  }

  @UseGuards(CommonJwtAuthGuard)
  @Post('feedback')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBody({ type: AddFeedbackDto })
  @ApiOperation({
    summary: 'Write to the people who make CVKeeper',
    description:
      'Signed-in users only, a few times a day, so that bots cannot flood it.',
  })
  @ApiResponse({ status: 204, description: 'Kept' })
  @ApiResponse({ status: 401, description: 'Not signed in' })
  @ApiResponse({
    status: 429,
    description: 'The daily limit of the account is reached',
    type: LimitReachedDto,
  })
  addFeedback(
    @CurrentUserId() userId: string,
    @Body() dto: AddFeedbackDto,
    @RequestLanguage() language: MailLanguage,
    @Req() req: express.Request,
  ): Promise<void> {
    return this.feedback.add(userId, dto, {
      language,
      browser: req.get('user-agent'),
    });
  }
}
