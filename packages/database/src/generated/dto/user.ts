import { RefreshToken } from './refresh_token'
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'

export class User {
	@ApiProperty({ type: String })
	id: string

	@ApiProperty({ type: String })
	name: string

	@ApiProperty({ type: String })
	email: string

	@ApiPropertyOptional({ type: Date })
	emailVerified?: Date

	@ApiPropertyOptional({ type: String })
	passwordHash?: string

	@ApiProperty({ isArray: true, type: () => RefreshToken })
	refreshTokens: RefreshToken[]

	@ApiProperty({ type: Date })
	createdAt: Date

	@ApiProperty({ type: Date })
	updatedAt: Date
}
