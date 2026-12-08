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

@ApiTags('auth')
@Controller('api/auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  private setAuthCookies(
    res: express.Response,
    tokens: { accessToken: string; refreshToken: string },
  ) {
    res.cookie('access_token', tokens.accessToken, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 15 * 60 * 1000, // 15 минут
    });

    res.cookie('refresh_token', tokens.refreshToken, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 дней
    });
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
    const result = await this.authService.login(loginDto);
    this.setAuthCookies(res, result.tokens);
    return result;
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
    const result = await this.authService.register(registerDto);
    this.setAuthCookies(res, result.tokens);
    return result;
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
    const result = await this.authService.refresh(userId, refreshToken);
    this.setAuthCookies(res, result.tokens);
    return result;
  }

  @UseGuards(CommonJwtAuthGuard)
  @Get('me')
  async me(@CurrentUserId() userId: string) {
    return this.authService.me(userId);
  }
}
