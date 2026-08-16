import { User as _User } from './user';
import { RefreshToken as _RefreshToken } from './refresh_token';

export namespace PrismaModel {
  export class User extends _User {}
  export class RefreshToken extends _RefreshToken {}

  export const extraModels = [User, RefreshToken];
}
