import { User as _User } from './user';
import { RefreshToken as _RefreshToken } from './refresh_token';
import { EmailCode as _EmailCode } from './email_code';

export namespace PrismaModel {
  export class User extends _User {}
  export class RefreshToken extends _RefreshToken {}
  export class EmailCode extends _EmailCode {}

  export const extraModels = [User, RefreshToken, EmailCode];
}
