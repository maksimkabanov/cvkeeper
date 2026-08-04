/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { ApiUser } from './ApiUser';
export type AuthResponse = {
    success: boolean;
    user: ApiUser;
    accessToken: string;
    refreshToken: string;
    expiresIn: number;
    tokenType: AuthResponse.tokenType;
};
export namespace AuthResponse {
    export enum tokenType {
        BEARER = 'Bearer',
    }
}

