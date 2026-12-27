import { Module } from "@nestjs/common";
import { PassportModule } from "@nestjs/passport";
import { CommonJwtStrategy } from "./jwt.strategy";
import { CommonJwtAuthGuard } from "./guards";
import {
  AccountPlansGuard,
  AccountPlansStrategy,
} from "./account-plans.strategy";
import {
  CompanyAccountGuard,
  CompanyAccountStrategy,
} from "./company-account.strategy";
import {
  CompanyInvitationGuard,
  CompanyInvitationStrategy,
} from "./company-invitation.strategy";
import {
  CompanyMembershipsGuard,
  CompanyMembershipsStrategy,
} from "./company-memberships.strategy";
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
    LimitsResetStrategy,
    LimitsResetGuard,
    ProductStepsStrategy,
    ProductStepsGuard,
    SharingBlockStrategy,
    SharingBlockGuard,
    AccountPlansStrategy,
    AccountPlansGuard,
    CompanyAccountStrategy,
    CompanyAccountGuard,
    CompanyInvitationStrategy,
    CompanyInvitationGuard,
    CompanyMembershipsStrategy,
    CompanyMembershipsGuard,
  ],
  exports: [
    PassportModule,
    CommonJwtAuthGuard,
    LimitsResetGuard,
    ProductStepsGuard,
    SharingBlockGuard,
    AccountPlansGuard,
    CompanyAccountGuard,
    CompanyInvitationGuard,
    CompanyMembershipsGuard,
  ],
})
export class CommonAuthModule {}
