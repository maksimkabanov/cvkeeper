import { Module } from "@nestjs/common";
import { PassportModule } from "@nestjs/passport";
import { CommonJwtStrategy } from "./jwt.strategy";
import { CommonJwtAuthGuard } from "./guards";

/**
 * Verifies access tokens. Every service imports it; it needs only the
 * public key. Refresh tokens are handled by the auth service alone.
 */
@Module({
  imports: [PassportModule.register({ defaultStrategy: "jwt" })],
  providers: [
    CommonJwtStrategy,
    CommonJwtAuthGuard,
  ],
  exports: [
    PassportModule,
    CommonJwtAuthGuard,
  ],
})
export class CommonAuthModule {}
