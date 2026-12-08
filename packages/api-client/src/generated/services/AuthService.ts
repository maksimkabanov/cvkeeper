/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class AuthService {
    /**
     * User authentication
     * @param requestBody
     * @returns any Successfully authenticated
     * @throws ApiError
     */
    public static authControllerLogin(
        requestBody: {
            /**
             * User email
             */
            email: string;
            /**
             * User password
             */
            password: string;
            /**
             * Keep the session on this device: long-lived refresh token in a persistent cookie. Otherwise session cookies are used.
             */
            rememberMe?: boolean;
        },
    ): CancelablePromise<{
        user: {
            id: string;
            name: string;
            email: string;
            emailVerified?: string;
            passwordHash?: string;
            createdAt: string;
            updatedAt: string;
        } | null;
        tokens: {
            accessToken: string;
            refreshToken: string;
        };
    }> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/auth/login',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `Bad Request`,
                401: `Invalid credentials`,
                500: `Internal Server Error`,
            },
        });
    }
    /**
     * User registration
     * @param requestBody
     * @returns any User successfully registered
     * @throws ApiError
     */
    public static authControllerRegister(
        requestBody: {
            name: string;
            email: string;
            password: string;
            /**
             * Keep the session on this device: long-lived refresh token in a persistent cookie. Otherwise session cookies are used.
             */
            rememberMe?: boolean;
        },
    ): CancelablePromise<{
        user: {
            id: string;
            name: string;
            email: string;
            emailVerified?: string;
            passwordHash?: string;
            createdAt: string;
            updatedAt: string;
        } | null;
        tokens: {
            accessToken: string;
            refreshToken: string;
        };
    }> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/auth/register',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * User logout
     * @returns any
     * @throws ApiError
     */
    public static authControllerLogout(): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/auth/logout',
        });
    }
    /**
     * @returns any
     * @throws ApiError
     */
    public static authControllerRefresh(): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/auth/refresh',
        });
    }
    /**
     * @returns any
     * @throws ApiError
     */
    public static authControllerMe(): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/auth/me',
        });
    }
}
