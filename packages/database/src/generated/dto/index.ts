import { User as _User } from './user'
import { RefreshToken as _RefreshToken } from './refresh_token'
import { ProfileData as _ProfileData } from './profile_data'
import { Template as _Template } from './template'

export namespace PrismaModel {
	export class User extends _User {}
	export class RefreshToken extends _RefreshToken {}
	export class ProfileData extends _ProfileData {}
	export class Template extends _Template {}

	export const extraModels = [User, RefreshToken, ProfileData, Template]
}
