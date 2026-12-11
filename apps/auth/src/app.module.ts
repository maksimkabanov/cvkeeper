import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AuthController } from './app.controller';
import { AuthService } from './app.service';
import { PrismaService } from './prisma.service';
import { CommonAuthModule } from '@repo/common-auth';
import { JwtRefreshGuard, JwtRefreshStrategy } from './jwt-refresh.strategy';
import { EmailCodeService } from './email-codes/email-code.service';
import { MailService } from './mail/mail.service';
import { RateLimitModule } from './rate-limits';

@Module({
  imports: [JwtModule.register({}), CommonAuthModule, RateLimitModule],
  controllers: [AuthController],
  providers: [
    AuthService,
    PrismaService,
    JwtRefreshStrategy,
    JwtRefreshGuard,
    EmailCodeService,
    MailService,
  ],
  exports: [AuthService],
})
export class AppModule {}
