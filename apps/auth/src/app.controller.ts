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
  Param,
  Patch,
  Query,
  Delete,
  Put,
} from '@nestjs/common';
import type express from 'express';
import { ApiTags, ApiOperation, ApiResponse, ApiBody } from '@nestjs/swagger';
import { AccountService } from './account/account.service';
import {
  AdminPageQueryDto,
  UsersPageDto,
  UsersQueryDto,
} from './admin/admin.dto';
import { AdminGuard } from './admin/admin.guard';
import { AdminService } from './admin/admin.service';
import { HoldErrors, HoldEveryAnswer } from './answer-time-floor';
import { LimitReachedDto, ServiceLimitReachedDto } from './limit-reached';
import { CaptchaService } from './captcha/captcha.service';
import {
  CaptchaConfigDto,
  CurrentAccountDto,
  ChangeEmailDto,
  ChangePasswordDto,
  ConfirmEmailChangeDto,
  DeleteAccountDto,
  EmailDto,
  LoginDto,
  LoginResult,
  RegisterDto,
  RegisterResult,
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
import {
  AddFeedbackDto,
  FeedbackPageDto,
  FeedbackQueryDto,
  MarkFeedbackDto,
} from './feedback/feedback.dto';
import { FeedbackService } from './feedback/feedback.service';
import { JwtRefreshGuard } from './jwt-refresh.strategy';
import { authCookieOptions } from './auth-cookies';
import { CredentialRateLimit, MailRateLimit } from './rate-limits';
import { ACCESS_TOKEN_TTL_MS, refreshTokenTtlMs } from './token-lifetimes';
import {
  AddPlanRequestDto,
  PlanOffersDto,
  PlanRequestsPageDto,
} from './plans/plan-requests.dto';
import { PlanRequestsService } from './plans/plan-requests.service';
import { PasswordResetService } from './password-reset/password-reset.service';
import { SignInService } from './sign-in/sign-in.service';
import { TokenService } from './tokens/token.service';
import { type AuthSession, type CurrentAccount } from './types';

@ApiTags('auth')
@Controller('api/auth')
export class AuthController {
  constructor(
    private readonly signIn: SignInService,
    private readonly passwordReset: PasswordResetService,
    private readonly tokenService: TokenService,
    private readonly account: AccountService,
    private readonly emailChange: EmailChangeService,
    private readonly captcha: CaptchaService,
    private readonly admin: AdminService,
    private readonly planRequests: PlanRequestsService,
    private readonly feedback: FeedbackService,
  ) {}

  /**
   * Sets the auth cookies and returns the response body. The tokens travel
   * only in httpOnly cookies, never in the body, so page scripts cannot read
   * them. With "remember me" the cookies are persistent; otherwise they are
   * session cookies (no maxAge), which the browser drops when it closes.
   */
  private sendSession(
    res: express.Response,
    { tokens, user, persistent }: AuthSession,
  ): LoginResult {
    const base = authCookieOptions();

    res.cookie(
      'access_token',
      tokens.accessToken,
      persistent ? { ...base, maxAge: ACCESS_TOKEN_TTL_MS } : base,
    );
    res.cookie(
      'refresh_token',
      tokens.refreshToken,
      persistent ? { ...base, maxAge: refreshTokenTtlMs(true) } : base,
    );

    return { user };
  }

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
      'Email is not verified; a new verification code is sent (at most once a minute and ten times a day)',
    type: EmailNotVerifiedDto,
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
    return this.sendSession(res, session);
  }

  @Get('captcha')
  @ApiOperation({ summary: 'Public settings of the sign-up captcha' })
  @ApiResponse({ status: 200, type: CaptchaConfigDto })
  captchaConfig(): CaptchaConfigDto {
    return { siteKey: this.captcha.siteKey };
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
    return this.sendSession(res, session);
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
    return this.sendSession(res, session);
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
  @ApiResponse({ status: 403, description: 'Wrong current password' })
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
    return this.sendSession(res, session);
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
  @ApiResponse({ status: 403, description: 'Wrong password' })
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
    return this.sendSession(res, session);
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
  @ApiResponse({ status: 204, description: 'Kept for the admin' })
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

  // ==========================================
  // ADMIN
  // ==========================================
  @UseGuards(CommonJwtAuthGuard, AdminGuard)
  @Get('admin/users')
  @ApiOperation({
    summary: 'Accounts for the admin, newest first, with search',
  })
  @ApiResponse({ status: 200, type: UsersPageDto })
  @ApiResponse({ status: 403, description: 'The account is not an admin' })
  adminUsers(@Query() query: UsersQueryDto): Promise<UsersPageDto> {
    return this.admin.usersPage(query);
  }

  @UseGuards(CommonJwtAuthGuard, AdminGuard)
  @Post('admin/users/:id/reset-limits')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Start the limits over time of an account anew',
    description:
      'Prints and files read into a profile. Not the number of profiles, nor the limits of emails and feedback.',
  })
  @ApiResponse({ status: 204, description: 'Reset' })
  @ApiResponse({ status: 403, description: 'The account is not an admin' })
  @ApiResponse({ status: 404, description: 'No such account' })
  adminResetLimits(@Param('id') id: string): Promise<void> {
    return this.admin.resetLimits(id);
  }

  @UseGuards(CommonJwtAuthGuard, AdminGuard)
  @Put('admin/users/:id/sharing-block')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Stop an account from sharing resumes',
    description: 'Its links open for nobody and it cannot make new ones.',
  })
  @ApiResponse({ status: 204, description: 'Blocked' })
  @ApiResponse({ status: 403, description: 'The account is not an admin' })
  @ApiResponse({ status: 404, description: 'No such account' })
  adminBlockSharing(@Param('id') id: string): Promise<void> {
    return this.admin.setSharingBlocked(id, true);
  }

  @UseGuards(CommonJwtAuthGuard, AdminGuard)
  @Delete('admin/users/:id/sharing-block')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Allow an account to share resumes again',
    description: 'The links it had open again.',
  })
  @ApiResponse({ status: 204, description: 'Allowed' })
  @ApiResponse({ status: 403, description: 'The account is not an admin' })
  @ApiResponse({ status: 404, description: 'No such account' })
  adminAllowSharing(@Param('id') id: string): Promise<void> {
    return this.admin.setSharingBlocked(id, false);
  }

  @UseGuards(CommonJwtAuthGuard, AdminGuard)
  @Get('admin/plan-requests')
  @ApiOperation({ summary: 'Requests for paid plans, newest first' })
  @ApiResponse({ status: 200, type: PlanRequestsPageDto })
  @ApiResponse({ status: 403, description: 'The account is not an admin' })
  adminPlanRequests(
    @Query() query: AdminPageQueryDto,
  ): Promise<PlanRequestsPageDto> {
    return this.planRequests.page(query);
  }

  @UseGuards(CommonJwtAuthGuard, AdminGuard)
  @Get('admin/feedback')
  @ApiOperation({ summary: 'What users wrote to us, newest first' })
  @ApiResponse({ status: 200, type: FeedbackPageDto })
  @ApiResponse({ status: 403, description: 'The account is not an admin' })
  adminFeedback(@Query() query: FeedbackQueryDto): Promise<FeedbackPageDto> {
    return this.feedback.page(query);
  }

  @UseGuards(CommonJwtAuthGuard, AdminGuard)
  @Patch('admin/feedback/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBody({ type: MarkFeedbackDto })
  @ApiOperation({ summary: 'Mark feedback as fixed, or open it again' })
  @ApiResponse({ status: 204, description: 'Marked' })
  @ApiResponse({ status: 403, description: 'The account is not an admin' })
  @ApiResponse({ status: 404, description: 'No such feedback' })
  adminMarkFeedback(
    @Param('id') id: string,
    @Body() dto: MarkFeedbackDto,
  ): Promise<void> {
    return this.feedback.mark(id, dto.fixed);
  }
}
