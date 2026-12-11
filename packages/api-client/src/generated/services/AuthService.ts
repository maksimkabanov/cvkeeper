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
                403: `Email is not verified; a new verification code is sent (at most once a minute)`,
                500: `Internal Server Error`,
            },
        });
    }
    /**
     * User registration
     * Creates an account and emails a verification code. Sign-in happens on verify-email.
     * @param requestBody
     * @returns any User registered, verification code sent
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
        /**
         * Where the verification code was sent
         */
        email: string;
    }> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/auth/register',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                409: `Email already registered`,
            },
        });
    }
    /**
     * Confirm the email with a code and sign in
     * @param requestBody
     * @returns any Signed in
     * @throws ApiError
     */
    public static authControllerVerifyEmail(
        requestBody: {
            email: string;
            /**
             * 6-digit code from the email
             */
            code: string;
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
            url: '/api/auth/verify-email',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `Invalid or expired code`,
            },
        });
    }
    /**
     * Send a new email verification code
     * Always answers success, whether or not the account exists. At most one code a minute.
     * @param requestBody
     * @returns any
     * @throws ApiError
     */
    public static authControllerResendVerification(
        requestBody: {
            email: string;
        },
    ): CancelablePromise<{
        success: boolean;
    }> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/auth/resend-verification',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * Send a password reset code
     * Always answers success, whether or not the account exists. At most one code a minute.
     * @param requestBody
     * @returns any
     * @throws ApiError
     */
    public static authControllerForgotPassword(
        requestBody: {
            email: string;
        },
    ): CancelablePromise<{
        success: boolean;
    }> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/auth/forgot-password',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * Set a new password with a reset code
     * Signs the user out on every device.
     * @param requestBody
     * @returns any
     * @throws ApiError
     */
    public static authControllerResetPassword(
        requestBody: {
            email: string;
            /**
             * 6-digit code from the email
             */
            code: string;
            /**
             * New password
             */
            password: string;
        },
    ): CancelablePromise<{
        success: boolean;
    }> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/auth/reset-password',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `Invalid or expired code`,
            },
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
