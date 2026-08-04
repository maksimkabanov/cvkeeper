import type { User } from "@prisma/client";

export type ApiUser = {
  id: string;
  name: string;
  email: string;
  emailVerified: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

export function toApiUser(user: User): ApiUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    emailVerified: user.emailVerified,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

export type AuthTokens = {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  tokenType: "Bearer";
};

export type AuthResult = {
  user: ApiUser;
  tokens: AuthTokens;
};
