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

/** The api refused, or failed: `status` is its answer. */
export class ApiAnswerError extends Error {
  constructor(readonly status: number) {
    super(`api answered ${status}`);
  }
}

type Order = { subject: string; audience: string };

/** Gives orders to the api over routes the gateway does not expose. */
@Injectable()
export class InternalApiService {
  private readonly apiUrl = readApiInternalUrl();

  constructor(private readonly jwtService: JwtService) {}

  /** Has the api delete what the route holds of `subject`, see `put`. */
  delete(path: string, about: Order, claims?: object): Promise<void> {
    return this.order('DELETE', path, about, claims);
  }

  /**
   * Has the api set what the route holds of `subject`, see `request`. What to
   * set, if there is more to say, goes into the token as `claims`.
   */
  put(path: string, about: Order, claims?: object): Promise<void> {
    return this.order('PUT', path, about, claims);
  }

  /** Asks the api a question; `body` may hold ids, never more of an account. */
  async ask<T>(path: string, body: object, about: Order): Promise<T> {
    const response = await this.request('POST', path, about, { body });
    return (await response.json()) as T;
  }

  private async order(
    method: 'PUT' | 'DELETE',
    path: string,
    about: Order,
    claims?: object,
  ): Promise<void> {
    await this.request(method, path, about, { claims });
  }

  /**
   * Sends a token that names the `subject` and is good for this purpose
   * (`audience`) only. Rejects unless the api confirms.
   */
  private async request(
    method: 'POST' | 'PUT' | 'DELETE',
    path: string,
    { subject, audience }: Order,
    { claims, body }: { claims?: object; body?: object } = {},
  ): Promise<Response> {
    const token = await this.jwtService.signAsync(claims ?? {}, {
      privateKey: getJwtPrivateKey(),
      algorithm: JWT_ALGORITHM,
      subject,
      audience,
      expiresIn: TOKEN_TTL_SECONDS,
    });
    const response = await fetch(`${this.apiUrl}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body && { 'Content-Type': 'application/json' }),
      },
      ...(body && { body: JSON.stringify(body) }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (!response.ok) throw new ApiAnswerError(response.status);
    return response;
  }
}
