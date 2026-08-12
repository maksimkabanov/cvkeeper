import { User } from './user'
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'

export class RefreshToken {
	@ApiProperty({ type: String })
	id: string

	@ApiProperty({ type: String })
	tokenHash: string

	@ApiProperty({ type: String })
	userId: string

	@ApiProperty({ type: () => User })
	user: User

	@ApiProperty({ type: Date })
	expiresAt: Date

	@ApiPropertyOptional({ type: Date })
	revokedAt?: Date

	@ApiProperty({ type: Date })
	createdAt: Date
}
