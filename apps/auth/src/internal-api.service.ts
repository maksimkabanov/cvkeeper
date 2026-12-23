import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { getJwtPrivateKey, JWT_ALGORITHM } from '@repo/common-auth';

const REQUEST_TIMEOUT_MS = 10 * 1000;
const TOKEN_TTL_SECONDS = 60;

/** Where the api listens inside the network, not the public gateway. */
export function readApiInternalUrl(
  env: NodeJS.ProcessEnv = process.env,
): string {
  const url = env.API_INTERNAL_URL?.trim();
  if (url) return url.replace(/\/+$/, '');
  if (env.NODE_ENV === 'production') {
    throw new Error(
      'Environment variable API_INTERNAL_URL is required in production',
    );
  }
  return 'http://127.0.0.1:3002';
}

/** Gives orders to the api over routes the gateway does not expose. */
@Injectable()
export class InternalApiService {
  private readonly apiUrl = readApiInternalUrl();

  constructor(private readonly jwtService: JwtService) {}

  /**
   * Has the api delete what the route holds of `subject`, with a token good
   * for this purpose (`audience`) only. Rejects unless the api confirms.
   */
  async delete(
    path: string,
    { subject, audience }: { subject: string; audience: string },
  ): Promise<void> {
    const token = await this.jwtService.signAsync(
      {},
      {
        privateKey: getJwtPrivateKey(),
        algorithm: JWT_ALGORITHM,
        subject,
        audience,
        expiresIn: TOKEN_TTL_SECONDS,
      },
    );
    const response = await fetch(`${this.apiUrl}${path}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`api answered ${response.status}`);
  }
}
