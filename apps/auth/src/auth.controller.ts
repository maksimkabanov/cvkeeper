import {
  Controller,
  Post,
  Body,
  HttpCode,
  HttpStatus,
  Res,
  UseGuards,
  Get,
} from '@nestjs/common';
import express from 'express';
import { ApiTags, ApiOperation, ApiResponse, ApiBody } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { LoginResult, LoginDto } from './dto/auth.dto';
import {
  CommonJwtRefreshGuard,
  CurrentUserId,
  CurrentUser,
  CommonJwtAuthGuard,
} from '@repo/common-auth';

@ApiTags('auth')
@Controller('api/auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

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
    return await this.authService.login(loginDto);
  }

  @UseGuards(CommonJwtRefreshGuard)
  @Post('refresh')
  async refresh(
    @CurrentUserId() userId: string,
    @CurrentUser('refreshToken') refreshToken: string,
  ) {
    // В сервис приходят гарантированно валидные userId и сам токен
    return this.authService.refresh(userId, refreshToken);
  }

  @UseGuards(CommonJwtAuthGuard)
  @Get('me')
  async me(@CurrentUserId() userId: string) {
    return this.authService.me(userId);
  }
}
