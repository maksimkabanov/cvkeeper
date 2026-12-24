import { Module } from "@nestjs/common";
import { PassportModule } from "@nestjs/passport";
import { CommonJwtStrategy } from "./jwt.strategy";
import { CommonJwtAuthGuard } from "./guards";
import {
  AccountDeletionGuard,
  AccountDeletionStrategy,
} from "./account-deletion.strategy";
import {
  AccountPlansGuard,
  AccountPlansStrategy,
} from "./account-plans.strategy";
import { LimitsResetGuard, LimitsResetStrategy } from "./limits-reset.strategy";
import {
  ProductStepsGuard,
  ProductStepsStrategy,
} from "./product-steps.strategy";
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
    ProductStepsStrategy,
    ProductStepsGuard,
    SharingBlockStrategy,
    SharingBlockGuard,
    AccountPlansStrategy,
    AccountPlansGuard,
  ],
  exports: [
    PassportModule,
    CommonJwtAuthGuard,
    AccountDeletionGuard,
    LimitsResetGuard,
    ProductStepsGuard,
    SharingBlockGuard,
    AccountPlansGuard,
  ],
})
export class CommonAuthModule {}
