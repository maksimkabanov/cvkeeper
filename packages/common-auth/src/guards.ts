import { Injectable } from "@nestjs/common";
import { AuthGuard } from "@nestjs/passport";

@Injectable()
export class CommonJwtAuthGuard extends AuthGuard("jwt") {}

@Injectable()
export class CommonJwtRefreshGuard extends AuthGuard("jwt-refresh") {}
