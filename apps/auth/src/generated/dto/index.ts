import { User as _User } from './user';
import { RefreshToken as _RefreshToken } from './refresh_token';
import { EmailCode as _EmailCode } from './email_code';
import { AccountDeletion as _AccountDeletion } from './account_deletion';

export namespace PrismaModel {
  export class User extends _User {}
  export class RefreshToken extends _RefreshToken {}
  export class EmailCode extends _EmailCode {}
  export class AccountDeletion extends _AccountDeletion {}

  export const extraModels = [User, RefreshToken, EmailCode, AccountDeletion];
}
