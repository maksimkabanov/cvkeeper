import { Module } from "@nestjs/common";
import { PassportModule } from "@nestjs/passport";
import { CommonJwtStrategy } from "./jwt.strategy";
import { CommonJwtRefreshStrategy } from "./jwt-refresh.strategy";
import { CommonJwtAuthGuard, CommonJwtRefreshGuard } from "./guards";

@Module({
  imports: [PassportModule.register({ defaultStrategy: "jwt" })],
  providers: [
    CommonJwtStrategy,
    CommonJwtRefreshStrategy,
    CommonJwtAuthGuard,
    CommonJwtRefreshGuard,
  ],
  exports: [PassportModule, CommonJwtAuthGuard, CommonJwtRefreshGuard],
})
export class CommonAuthModule {}
