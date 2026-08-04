/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { AuthResponse } from '../models/AuthResponse';
import type { LoginRequest } from '../models/LoginRequest';
import type { LogoutRequest } from '../models/LogoutRequest';
import type { LogoutResponse } from '../models/LogoutResponse';
import type { RefreshRequest } from '../models/RefreshRequest';
import type { RegisterRequest } from '../models/RegisterRequest';
import type { UserProfileResponse } from '../models/UserProfileResponse';
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class DefaultService {
    /**
     * User authentication
     * @param requestBody
     * @returns AuthResponse Successfully authenticated
     * @throws ApiError
     */
    public static postApiAuthLogin(
        requestBody?: LoginRequest,
    ): CancelablePromise<AuthResponse> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/auth/login',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                401: `Invalid credentials`,
            },
        });
    }
    /**
     * User registration
     * @param requestBody
     * @returns AuthResponse User registered successfully
     * @throws ApiError
     */
    public static postApiAuthRegister(
        requestBody?: RegisterRequest,
    ): CancelablePromise<AuthResponse> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/auth/register',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `Bad request or missing/invalid fields`,
                409: `Email already registered`,
            },
        });
    }
    /**
     * Get current authenticated user session
     * @returns UserProfileResponse Session data retrieved
     * @throws ApiError
     */
    public static getApiAuthMe(): CancelablePromise<UserProfileResponse> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/auth/me',
            errors: {
                401: `Unauthorized or session expired`,
            },
        });
    }
    /**
     * Refresh access token using a refresh token
     * @param requestBody
     * @returns AuthResponse Tokens refreshed successfully
     * @throws ApiError
     */
    public static postApiAuthRefresh(
        requestBody?: RefreshRequest,
    ): CancelablePromise<AuthResponse> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/auth/refresh',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                401: `Invalid or expired refresh token`,
            },
        });
    }
    /**
     * Revoke refresh token and clear session cookies
     * @param requestBody
     * @returns LogoutResponse Logged out successfully
     * @throws ApiError
     */
    public static postApiAuthLogout(
        requestBody?: LogoutRequest,
    ): CancelablePromise<LogoutResponse> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/auth/logout',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
}
