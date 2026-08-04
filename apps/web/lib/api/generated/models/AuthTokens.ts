/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
export type AuthTokens = {
    accessToken: string;
    refreshToken: string;
    expiresIn: number;
    tokenType: AuthTokens.tokenType;
};
export namespace AuthTokens {
    export enum tokenType {
        BEARER = 'Bearer',
    }
}

