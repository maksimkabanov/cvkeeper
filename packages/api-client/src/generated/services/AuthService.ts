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
            email?: string;
            emailVerified?: string;
            createdAt: string;
            updatedAt: string;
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
                403: `Email is not verified; a new verification code is sent (at most once a minute and ten times a day)`,
                429: `Too many requests from this IP; try again in a minute`,
                500: `Internal Server Error`,
                503: `Email is not verified and all email codes of the day are sent (\`SERVICE_LIMIT_REACHED\`)`,
            },
        });
    }
    /**
     * Public settings of the sign-up captcha
     * @returns any
     * @throws ApiError
     */
    public static authControllerCaptchaConfig(): CancelablePromise<{
        /**
         * Cloudflare Turnstile site key; null when the captcha is off
         */
        siteKey: string | null;
    }> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/auth/captcha',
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
             * Cloudflare Turnstile token; required when `GET /api/auth/captcha` returns a site key
             */
            captchaToken?: string;
        },
    ): CancelablePromise<{
        /**
         * Where the verification code was sent
         */
        email: string;
        /**
         * The code went, or may still go, through our own mail server: tell the user to look in the spam folder
         */
        checkSpam: boolean;
    }> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/auth/register',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                403: `Captcha check failed`,
                409: `Email already registered`,
                429: `Too many requests from this IP; try again in a minute`,
                503: `All email codes of the day are sent (\`SERVICE_LIMIT_REACHED\`)`,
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
            email?: string;
            emailVerified?: string;
            createdAt: string;
            updatedAt: string;
        };
    }> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/auth/verify-email',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `Invalid or expired code`,
                429: `Too many requests from this IP; try again in a minute`,
            },
        });
    }
    /**
     * Send a new email verification code
     * Always answers success, whether or not the account exists. At most one code a minute and ten a day.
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
        /**
         * The code went, or may still go, through our own mail server: tell the user to look in the spam folder
         */
        checkSpam: boolean;
    }> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/auth/resend-verification',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                429: `Too many requests from this IP; try again in a minute`,
                503: `All email codes of the day are sent (\`SERVICE_LIMIT_REACHED\`)`,
            },
        });
    }
    /**
     * Send a password reset code
     * Always answers success, whether or not the account exists. At most one code a minute and ten a day.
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
        /**
         * The code went, or may still go, through our own mail server: tell the user to look in the spam folder
         */
        checkSpam: boolean;
    }> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/auth/forgot-password',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                429: `Too many requests from this IP; try again in a minute`,
                503: `All email codes of the day are sent (\`SERVICE_LIMIT_REACHED\`)`,
            },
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
                429: `Too many requests from this IP; try again in a minute`,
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
     * Set a new password, confirmed with the current one
     * Signs the user out on every other device and sets new cookies on this one.
     * @param requestBody
     * @returns any Password changed, new cookies set
     * @throws ApiError
     */
    public static authControllerChangePassword(
        requestBody: {
            /**
             * Current password
             */
            currentPassword: string;
            /**
             * New password
             */
            newPassword: string;
        },
    ): CancelablePromise<{
        user: {
            id: string;
            name: string;
            email?: string;
            emailVerified?: string;
            createdAt: string;
            updatedAt: string;
        };
    }> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/auth/change-password',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                401: `Not signed in`,
                403: `Wrong current password`,
                429: `Too many requests from this IP; try again in a minute`,
            },
        });
    }
    /**
     * Send a code to a new email of the account
     * The email changes only with confirm-email-change, at most once in 30 days. At most one code a minute and ten a day.
     * @param requestBody
     * @returns any
     * @throws ApiError
     */
    public static authControllerChangeEmail(
        requestBody: {
            /**
             * New email; the code is sent there
             */
            newEmail: string;
            /**
             * Current password
             */
            currentPassword: string;
        },
    ): CancelablePromise<{
        success: boolean;
        /**
         * The code went, or may still go, through our own mail server: tell the user to look in the spam folder
         */
        checkSpam: boolean;
    }> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/auth/change-email',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `Not an email, or already the email of the account`,
                401: `Not signed in`,
                403: `Wrong current password`,
                409: `Email already registered`,
                429: `Within a minute of the last code (no body code), or over a limit of the account (\`LIMIT_REACHED\`: \`emailCodes\` a day, \`emailChanges\` in 30 days)
                Too many requests from this IP; try again in a minute`,
                503: `All email codes of the day are sent (\`SERVICE_LIMIT_REACHED\`)`,
            },
        });
    }
    /**
     * Change the email with the code sent to the new one
     * Signs the user out on every other device and sets new cookies on this one.
     * @param requestBody
     * @returns any Email changed, new cookies set
     * @throws ApiError
     */
    public static authControllerConfirmEmailChange(
        requestBody: {
            /**
             * 6-digit code from the email
             */
            code: string;
        },
    ): CancelablePromise<{
        user: {
            id: string;
            name: string;
            email?: string;
            emailVerified?: string;
            createdAt: string;
            updatedAt: string;
        };
    }> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/auth/confirm-email-change',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `Invalid or expired code`,
                401: `Not signed in`,
                409: `Email already registered`,
                429: `The email changed less than 30 days ago (\`LIMIT_REACHED\`)
                Too many requests from this IP; try again in a minute`,
            },
        });
    }
    /**
     * Delete the account and all data of the user
     * Takes effect at once and cannot be undone. Signs the user out on every device.
     * @param requestBody
     * @returns any
     * @throws ApiError
     */
    public static authControllerDeleteAccount(
        requestBody: {
            /**
             * Current password, to confirm the deletion
             */
            password: string;
        },
    ): CancelablePromise<{
        success: boolean;
    }> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/auth/delete-account',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                401: `Not signed in`,
                403: `Wrong password`,
                429: `Too many requests from this IP; try again in a minute`,
            },
        });
    }
    /**
     * Rotate the refresh token and issue a new access token
     * @returns any New cookies set
     * @throws ApiError
     */
    public static authControllerRefresh(): CancelablePromise<{
        user: {
            id: string;
            name: string;
            email?: string;
            emailVerified?: string;
            createdAt: string;
            updatedAt: string;
        };
    }> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/auth/refresh',
            errors: {
                401: `Invalid or expired refresh token`,
            },
        });
    }
    /**
     * The account of the session
     * @returns any
     * @throws ApiError
     */
    public static authControllerMe(): CancelablePromise<{
        id: string;
        name: string;
        emailVerified?: string;
        createdAt: string;
        updatedAt: string;
        email: string;
        /**
         * Only in the answer to an admin: shows the menu of the admin pages. Access is checked by each admin route.
         */
        admin?: boolean;
    }> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/auth/me',
            errors: {
                401: `Not signed in`,
            },
        });
    }
    /**
     * The paid plans, and which of them the user has asked for
     * @returns any
     * @throws ApiError
     */
    public static authControllerPlanOffers(): CancelablePromise<{
        plans: Array<{
            plan: 'PLUS' | 'AI';
            /**
             * A month with VAT, in euro cents
             */
            priceCents: number;
            /**
             * The user has asked for it
             */
            requested: boolean;
        }>;
    }> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/auth/plan-requests',
            errors: {
                401: `Not signed in`,
            },
        });
    }
    /**
     * Ask for a paid plan
     * No plan is on sale yet: this charges nothing and changes no limit. Asking for the same plan again changes nothing.
     * @param requestBody
     * @returns any
     * @throws ApiError
     */
    public static authControllerRequestPlan(
        requestBody: {
            plan: 'PLUS' | 'AI';
            /**
             * The limit that led to the plans, or the account page
             */
            source: 'PROFILES' | 'PARSES' | 'PRINTS' | 'ACCOUNT';
        },
    ): CancelablePromise<{
        plans: Array<{
            plan: 'PLUS' | 'AI';
            /**
             * A month with VAT, in euro cents
             */
            priceCents: number;
            /**
             * The user has asked for it
             */
            requested: boolean;
        }>;
    }> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/auth/plan-requests',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                401: `Not signed in`,
            },
        });
    }
    /**
     * Write to the people who make CVKeeper
     * Signed-in users only, a few times a day, so that bots cannot flood it.
     * @param requestBody
     * @returns void
     * @throws ApiError
     */
    public static authControllerAddFeedback(
        requestBody: {
            type?: 'SUGGESTION' | 'BUG' | 'OTHER';
            text: string;
            /**
             * The page it was sent from, without ids
             */
            page: string;
            viewport: string;
            version: string;
        },
    ): CancelablePromise<void> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/auth/feedback',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                401: `Not signed in`,
                429: `The daily limit of the account is reached`,
            },
        });
    }
    /**
     * Accounts for the admin, newest first, with search
     * @param limit Most items to return
     * @param cursor `nextCursor` of the previous page; omit for the first page
     * @param search Part of the name or the email, in any case
     * @returns any
     * @throws ApiError
     */
    public static authControllerAdminUsers(
        limit: number = 50,
        cursor?: string,
        search?: string,
    ): CancelablePromise<{
        items: Array<{
            id: string;
            name: string;
            email?: string;
            emailVerified?: string;
            sharingBlockedAt?: string;
            createdAt: string;
        }>;
        /**
         * Pass as `cursor` for the next page; null on the last one
         */
        nextCursor: string | null;
        /**
         * Accounts that match the search, on every page together
         */
        total: number;
    }> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/auth/admin/users',
            query: {
                'limit': limit,
                'cursor': cursor,
                'search': search,
            },
            errors: {
                403: `The account is not an admin`,
            },
        });
    }
    /**
     * Start the limits over time of an account anew
     * Prints and files read into a profile. Not the number of profiles, nor the limits of emails and feedback.
     * @param id
     * @returns void
     * @throws ApiError
     */
    public static authControllerAdminResetLimits(
        id: string,
    ): CancelablePromise<void> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/auth/admin/users/{id}/reset-limits',
            path: {
                'id': id,
            },
            errors: {
                403: `The account is not an admin`,
                404: `No such account`,
            },
        });
    }
    /**
     * Stop an account from sharing resumes
     * Its links open for nobody and it cannot make new ones.
     * @param id
     * @returns void
     * @throws ApiError
     */
    public static authControllerAdminBlockSharing(
        id: string,
    ): CancelablePromise<void> {
        return __request(OpenAPI, {
            method: 'PUT',
            url: '/api/auth/admin/users/{id}/sharing-block',
            path: {
                'id': id,
            },
            errors: {
                403: `The account is not an admin`,
                404: `No such account`,
            },
        });
    }
    /**
     * Allow an account to share resumes again
     * The links it had open again.
     * @param id
     * @returns void
     * @throws ApiError
     */
    public static authControllerAdminAllowSharing(
        id: string,
    ): CancelablePromise<void> {
        return __request(OpenAPI, {
            method: 'DELETE',
            url: '/api/auth/admin/users/{id}/sharing-block',
            path: {
                'id': id,
            },
            errors: {
                403: `The account is not an admin`,
                404: `No such account`,
            },
        });
    }
    /**
     * Requests for paid plans, newest first
     * @param limit Most items to return
     * @param cursor `nextCursor` of the previous page; omit for the first page
     * @returns any
     * @throws ApiError
     */
    public static authControllerAdminPlanRequests(
        limit: number = 50,
        cursor?: string,
    ): CancelablePromise<{
        items: Array<{
            id: string;
            priceCents: number;
            createdAt: string;
            plan: 'PLUS' | 'AI';
            source: 'PROFILES' | 'PARSES' | 'PRINTS' | 'ACCOUNT';
            name: string;
            email: string;
        }>;
        /**
         * Pass as `cursor` for the next page; null on the last one
         */
        nextCursor: string | null;
        /**
         * Requests of each plan, on every page together
         */
        totals: Array<{
            plan: 'PLUS' | 'AI';
            count: number;
        }>;
    }> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/auth/admin/plan-requests',
            query: {
                'limit': limit,
                'cursor': cursor,
            },
            errors: {
                403: `The account is not an admin`,
            },
        });
    }
    /**
     * What users wrote to us, newest first
     * @param limit Most items to return
     * @param cursor `nextCursor` of the previous page; omit for the first page
     * @param state Omit for all of it
     * @returns any
     * @throws ApiError
     */
    public static authControllerAdminFeedback(
        limit: number = 50,
        cursor?: string,
        state?: 'open' | 'fixed',
    ): CancelablePromise<{
        items: Array<{
            id: string;
            type: 'SUGGESTION' | 'BUG' | 'OTHER';
            text: string;
            page: string;
            /**
             * Language of the interface
             */
            language: string;
            /**
             * The `User-Agent` of the browser
             */
            browser: string;
            viewport: string;
            version: string;
            createdAt: string;
            fixedAt: string | null;
            name: string;
            email: string;
        }>;
        /**
         * Pass as `cursor` for the next page; null on the last one
         */
        nextCursor: string | null;
        /**
         * Not fixed yet, whatever the query asks for
         */
        open: number;
    }> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/auth/admin/feedback',
            query: {
                'limit': limit,
                'cursor': cursor,
                'state': state,
            },
            errors: {
                403: `The account is not an admin`,
            },
        });
    }
    /**
     * Mark feedback as fixed, or open it again
     * @param id
     * @param requestBody
     * @returns void
     * @throws ApiError
     */
    public static authControllerAdminMarkFeedback(
        id: string,
        requestBody: {
            /**
             * false opens it again
             */
            fixed: boolean;
        },
    ): CancelablePromise<void> {
        return __request(OpenAPI, {
            method: 'PATCH',
            url: '/api/auth/admin/feedback/{id}',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                403: `The account is not an admin`,
                404: `No such feedback`,
            },
        });
    }
}
