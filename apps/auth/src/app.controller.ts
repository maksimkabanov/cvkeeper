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
import express from 'express';
import { ApiTags, ApiOperation, ApiResponse, ApiBody } from '@nestjs/swagger';
import { AuthService } from './app.service';
import { LoginResult, LoginDto, RegisterDto } from './dto/auth.dto';
import {
  CurrentUserId,
  CurrentUser,
  CommonJwtAuthGuard,
} from '@repo/common-auth';
import { JwtRefreshGuard } from './jwt-refresh.strategy';
import { ACCESS_TOKEN_TTL_MS, refreshTokenTtlMs } from './token-lifetimes';
import { AuthSession } from './types';

@ApiTags('auth')
@Controller('api/auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  /**
   * Sets the auth cookies and returns the response body. With "remember me"
   * the cookies are persistent; otherwise they are session cookies (no
   * maxAge), which the browser drops when it closes.
   */
  private sendSession(
    res: express.Response,
    { tokens, user, persistent }: AuthSession,
  ): LoginResult {
    const base = { httpOnly: true, sameSite: 'lax', path: '/' } as const;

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

    return { user, tokens };
  }

  @Post('login')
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
  @ApiResponse({ status: 500, description: 'Internal Server Error' })
  async login(
    @Res({ passthrough: true }) res: express.Response,
    @Body() loginDto: LoginDto,
  ) {
    const session = await this.authService.login(loginDto);
    return this.sendSession(res, session);
  }

  @Post('register')
  @ApiBody({ type: RegisterDto })
  @ApiOperation({ summary: 'User registration' })
  @ApiResponse({
    status: 201,
    description: 'User successfully registered',
    type: LoginResult,
  })
  async register(
    @Res({ passthrough: true }) res: express.Response,
    @Body() registerDto: RegisterDto,
  ) {
    const session = await this.authService.register(registerDto);
    return this.sendSession(res, session);
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'User logout' })
  async logout(
    @Res({ passthrough: true }) res: express.Response,
    @Req() req: express.Request,
    @Body('refreshToken') bodyRefreshToken?: string,
  ) {
    const cookies = req.cookies as
      Record<string, string | undefined> | undefined;
    const refreshToken = cookies?.refresh_token || bodyRefreshToken;
    res.clearCookie('access_token', { path: '/' });
    res.clearCookie('refresh_token', { path: '/' });
    if (refreshToken) {
      return this.authService.logout(refreshToken);
    }
    return { success: true };
  }

  @UseGuards(JwtRefreshGuard)
  @Post('refresh')
  async refresh(
    @Res({ passthrough: true }) res: express.Response,
    @CurrentUserId() userId: string,
    @CurrentUser('refreshToken') refreshToken: string,
  ) {
    const session = await this.authService.refresh(userId, refreshToken);
    return this.sendSession(res, session);
  }

  @UseGuards(CommonJwtAuthGuard)
  @Get('me')
  async me(@CurrentUserId() userId: string) {
    return this.authService.me(userId);
  }
}
