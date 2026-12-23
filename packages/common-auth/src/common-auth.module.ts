import { Module } from "@nestjs/common";
import { PassportModule } from "@nestjs/passport";
import { CommonJwtStrategy } from "./jwt.strategy";
import { CommonJwtAuthGuard } from "./guards";
import {
  AccountDeletionGuard,
  AccountDeletionStrategy,
} from "./account-deletion.strategy";
import { LimitsResetGuard, LimitsResetStrategy } from "./limits-reset.strategy";
import {
  SharingBlockGuard,
  SharingBlockStrategy,
} from "./sharing-block.strategy";

/**
 * Verifies access tokens. Every service imports it; it needs only the
 * public key. Refresh tokens are handled by the auth service alone.
 */
@Module({
  imports: [PassportModule.register({ defaultStrategy: "jwt" })],
  providers: [
    CommonJwtStrategy,
    CommonJwtAuthGuard,
    AccountDeletionStrategy,
    AccountDeletionGuard,
    LimitsResetStrategy,
    LimitsResetGuard,
    SharingBlockStrategy,
    SharingBlockGuard,
  ],
  exports: [
    PassportModule,
    CommonJwtAuthGuard,
    AccountDeletionGuard,
    LimitsResetGuard,
    SharingBlockGuard,
  ],
})
export class CommonAuthModule {}
