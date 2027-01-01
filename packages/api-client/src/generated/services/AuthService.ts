/* Written by generate-client.mjs: do not edit */
/* eslint-disable */
import { request as __request } from '../../core/request';
export class AuthService {
    /**
     * User authentication
     * @param requestBody
     * @param signal Stops the request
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
        signal?: AbortSignal,
    ): Promise<{
        user: {
            id: string;
            name: string;
            email?: string;
            emailVerified?: string;
            createdAt: string;
            updatedAt: string;
        };
    }> {
        return __request({
            method: 'POST',
            url: '/api/auth/login',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `Bad Request`,
                401: `Invalid credentials`,
                403: `Email is not verified; a new verification code is sent (at most once a minute and ten times a day). Or the company of the account has deactivated it (\`ACCOUNT_DEACTIVATED\`)`,
                429: `Too many requests from this IP; try again in a minute`,
                500: `Internal Server Error`,
                503: `Email is not verified and all email codes of the day are sent (\`SERVICE_LIMIT_REACHED\`)`,
            },
            signal,
        });
    }
    /**
     * Public settings of the sign-up captcha
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static authControllerCaptchaConfig(
        signal?: AbortSignal,
    ): Promise<{
        /**
         * Cloudflare Turnstile site key; null when the captcha is off
         */
        siteKey: string | null;
    }> {
        return __request({
            method: 'GET',
            url: '/api/auth/captcha',
            signal,
        });
    }
    /**
     * Ways to sign in besides the email and password
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static authControllerSignInOptions(
        signal?: AbortSignal,
    ): Promise<{
        /**
         * Whether the browser can open `/api/auth/google` to sign in, or sign up, with Google
         */
        google: boolean;
    }> {
        return __request({
            method: 'GET',
            url: '/api/auth/sign-in-options',
            signal,
        });
    }
    /**
     * User registration
     * Creates an account and emails a verification code. Sign-in happens on verify-email.
     * @param requestBody
     * @param signal Stops the request
     * @returns any User registered, verification code sent
     * @throws ApiError
     */
    public static authControllerRegister(
        requestBody: {
            name: string;
            email: string;
            /**
             * An uppercase letter, a lowercase letter and a digit, without three digits in order such as 123 or 987. At most 72 bytes in UTF-8
             */
            password: string;
            /**
             * Cloudflare Turnstile token; required when `GET /api/auth/captcha` returns a site key
             */
            captchaToken?: string;
        },
        signal?: AbortSignal,
    ): Promise<{
        /**
         * Where the verification code was sent
         */
        email: string;
        /**
         * The code went, or may still go, through our own mail server: tell the user to look in the spam folder
         */
        checkSpam: boolean;
    }> {
        return __request({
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
            signal,
        });
    }
    /**
     * Confirm the email with a code and sign in
     * @param requestBody
     * @param signal Stops the request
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
        signal?: AbortSignal,
    ): Promise<{
        user: {
            id: string;
            name: string;
            email?: string;
            emailVerified?: string;
            createdAt: string;
            updatedAt: string;
        };
    }> {
        return __request({
            method: 'POST',
            url: '/api/auth/verify-email',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `Invalid or expired code`,
                429: `Too many requests from this IP; try again in a minute`,
            },
            signal,
        });
    }
    /**
     * Send a new email verification code
     * Always answers success, whether or not the account exists. At most one code a minute and ten a day.
     * @param requestBody
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static authControllerResendVerification(
        requestBody: {
            email: string;
        },
        signal?: AbortSignal,
    ): Promise<{
        success: boolean;
        /**
         * The code went, or may still go, through our own mail server: tell the user to look in the spam folder
         */
        checkSpam: boolean;
    }> {
        return __request({
            method: 'POST',
            url: '/api/auth/resend-verification',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                429: `Too many requests from this IP; try again in a minute`,
                503: `All email codes of the day are sent (\`SERVICE_LIMIT_REACHED\`)`,
            },
            signal,
        });
    }
    /**
     * Send a password reset code
     * Always answers success, whether or not the account exists. At most one code a minute and ten a day.
     * @param requestBody
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static authControllerForgotPassword(
        requestBody: {
            email: string;
        },
        signal?: AbortSignal,
    ): Promise<{
        success: boolean;
        /**
         * The code went, or may still go, through our own mail server: tell the user to look in the spam folder
         */
        checkSpam: boolean;
    }> {
        return __request({
            method: 'POST',
            url: '/api/auth/forgot-password',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                429: `Too many requests from this IP; try again in a minute`,
                503: `All email codes of the day are sent (\`SERVICE_LIMIT_REACHED\`)`,
            },
            signal,
        });
    }
    /**
     * Set a new password with a reset code
     * Signs the user out on every device.
     * @param requestBody
     * @param signal Stops the request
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
             * An uppercase letter, a lowercase letter and a digit, without three digits in order such as 123 or 987. At most 72 bytes in UTF-8
             */
            password: string;
        },
        signal?: AbortSignal,
    ): Promise<{
        success: boolean;
    }> {
        return __request({
            method: 'POST',
            url: '/api/auth/reset-password',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `Invalid or expired code`,
                429: `Too many requests from this IP; try again in a minute`,
            },
            signal,
        });
    }
    /**
     * User logout
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static authControllerLogout(
        signal?: AbortSignal,
    ): Promise<any> {
        return __request({
            method: 'POST',
            url: '/api/auth/logout',
            signal,
        });
    }
    /**
     * Set a new password, confirmed with the current one
     * Signs the user out on every other device and sets new cookies on this one.
     * @param requestBody
     * @param signal Stops the request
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
             * An uppercase letter, a lowercase letter and a digit, without three digits in order such as 123 or 987. At most 72 bytes in UTF-8
             */
            newPassword: string;
        },
        signal?: AbortSignal,
    ): Promise<{
        user: {
            id: string;
            name: string;
            email?: string;
            emailVerified?: string;
            createdAt: string;
            updatedAt: string;
        };
    }> {
        return __request({
            method: 'POST',
            url: '/api/auth/change-password',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                401: `Not signed in`,
                403: `Wrong current password`,
                429: `Too many requests from this IP; try again in a minute`,
            },
            signal,
        });
    }
    /**
     * Stop signing in to the account with Google
     * Signs the user out on every other device and sets new cookies on this one. An account without a password sets one first.
     * @param requestBody
     * @param signal Stops the request
     * @returns any Disconnected, new cookies set
     * @throws ApiError
     */
    public static authControllerDisconnectGoogle(
        requestBody: {
            /**
             * Current password
             */
            currentPassword: string;
        },
        signal?: AbortSignal,
    ): Promise<{
        user: {
            id: string;
            name: string;
            email?: string;
            emailVerified?: string;
            createdAt: string;
            updatedAt: string;
        };
    }> {
        return __request({
            method: 'POST',
            url: '/api/auth/disconnect-google',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                401: `Not signed in`,
                403: `Wrong current password`,
                429: `Too many requests from this IP; try again in a minute`,
            },
            signal,
        });
    }
    /**
     * Send a code to a new email of the account
     * The email changes only with confirm-email-change, at most once in 30 days. At most one code a minute and ten a day.
     * @param requestBody
     * @param signal Stops the request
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
        signal?: AbortSignal,
    ): Promise<{
        success: boolean;
        /**
         * The code went, or may still go, through our own mail server: tell the user to look in the spam folder
         */
        checkSpam: boolean;
    }> {
        return __request({
            method: 'POST',
            url: '/api/auth/change-email',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `Not an email, or already the email of the account`,
                401: `Not signed in`,
                403: `Wrong current password, or a company chose the email (\`COMPANY_ACCOUNT\`)`,
                409: `Email already registered`,
                429: `Within a minute of the last code (no body code), or over a limit of the account (\`LIMIT_REACHED\`: \`emailCodes\` a day, \`emailChanges\` in 30 days)

                Too many requests from this IP; try again in a minute`,
                503: `All email codes of the day are sent (\`SERVICE_LIMIT_REACHED\`)`,
            },
            signal,
        });
    }
    /**
     * Change the email with the code sent to the new one
     * Signs the user out on every other device and sets new cookies on this one.
     * @param requestBody
     * @param signal Stops the request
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
        signal?: AbortSignal,
    ): Promise<{
        user: {
            id: string;
            name: string;
            email?: string;
            emailVerified?: string;
            createdAt: string;
            updatedAt: string;
        };
    }> {
        return __request({
            method: 'POST',
            url: '/api/auth/confirm-email-change',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `Invalid or expired code`,
                401: `Not signed in`,
                403: `A company chose the email (\`COMPANY_ACCOUNT\`)`,
                409: `Email already registered`,
                429: `The email changed less than 30 days ago (\`LIMIT_REACHED\`)

                Too many requests from this IP; try again in a minute`,
            },
            signal,
        });
    }
    /**
     * Delete the account and all data of the user
     * Takes effect at once and cannot be undone. Signs the user out on every device.
     * @param requestBody
     * @param signal Stops the request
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
        signal?: AbortSignal,
    ): Promise<{
        success: boolean;
    }> {
        return __request({
            method: 'POST',
            url: '/api/auth/delete-account',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                401: `Not signed in`,
                403: `Wrong password, or the account belongs to a company (\`COMPANY_ACCOUNT\`), which alone may delete it`,
                429: `Too many requests from this IP; try again in a minute`,
            },
            signal,
        });
    }
    /**
     * Rotate the refresh token and issue a new access token
     * @param signal Stops the request
     * @returns any New cookies set
     * @throws ApiError
     */
    public static authControllerRefresh(
        signal?: AbortSignal,
    ): Promise<{
        user: {
            id: string;
            name: string;
            email?: string;
            emailVerified?: string;
            createdAt: string;
            updatedAt: string;
        };
    }> {
        return __request({
            method: 'POST',
            url: '/api/auth/refresh',
            errors: {
                401: `Invalid or expired refresh token`,
            },
            signal,
        });
    }
    /**
     * The account of the session
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static authControllerMe(
        signal?: AbortSignal,
    ): Promise<{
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
        /**
         * Only for an account its owner can sign in to with Google. `disconnect-google` ends that.
         */
        google?: boolean;
        /**
         * Only for an account without a password, whose owner signs in with Google. `forgot-password` sets one; changing the email and deleting the account ask for it.
         */
        noPassword?: boolean;
        /**
         * Only for an account a company made for an employee: its email cannot be changed, and only the company deletes it.
         */
        ofCompany?: boolean;
        /**
         * Only when there are any: rare tools the interface offers to this account.
         */
        features?: Array<'PROFILE_JSON'>;
        /**
         * Only when there are any: plans given to the account that the person was not told about yet, the best first. The owner of a company may have one of a person among them, which does not count.
         */
        newPlans?: Array<{
            plan: 'PLUS' | 'AI' | 'COMPANY_25' | 'COMPANY_100' | 'COMPANY_300';
            /**
             * null when it has no end
             */
            endsAt: string | null;
        }>;
    }> {
        return __request({
            method: 'GET',
            url: '/api/auth/me',
            errors: {
                401: `Not signed in`,
            },
            signal,
        });
    }
    /**
     * The person has read about a plan they were given
     * `newPlans` of the account names it no more.
     * @param requestBody
     * @param signal Stops the request
     * @returns void
     * @throws ApiError
     */
    public static authControllerSeenPlan(
        requestBody: {
            plan: 'PLUS' | 'AI' | 'COMPANY_25' | 'COMPANY_100' | 'COMPANY_300';
            /**
             * As it was shown: with another end it was given anew since, and the person does not know
             */
            endsAt: string | null;
        },
        signal?: AbortSignal,
    ): Promise<void> {
        return __request({
            method: 'POST',
            url: '/api/auth/seen-plan',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                401: `Not signed in`,
                404: `The account is deleted`,
            },
            signal,
        });
    }
    /**
     * The paid plans, and which of them the user has asked for
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static authControllerPlanOffers(
        signal?: AbortSignal,
    ): Promise<{
        plans: Array<{
            plan: 'PLUS' | 'AI' | 'COMPANY_25' | 'COMPANY_100' | 'COMPANY_300';
            /**
             * A month in euro cents: with VAT for a person, without it for a company
             */
            priceCents: number;
            /**
             * The user has asked for it and waits
             */
            requested: boolean;
            /**
             * When they asked; null when they do not wait for it
             */
            requestedAt: string | null;
            /**
             * Who asks for it gets a month for free; false once they have had it
             */
            freeMonth: boolean;
        }>;
        /**
         * Of use only to people of a company
         */
        companyPlans: Array<{
            plan: 'PLUS' | 'AI' | 'COMPANY_25' | 'COMPANY_100' | 'COMPANY_300';
            /**
             * A month in euro cents: with VAT for a person, without it for a company
             */
            priceCents: number;
            /**
             * The user has asked for it and waits
             */
            requested: boolean;
            /**
             * When they asked; null when they do not wait for it
             */
            requestedAt: string | null;
            /**
             * Who asks for it gets a month for free; false once they have had it
             */
            freeMonth: boolean;
        }>;
    }> {
        return __request({
            method: 'GET',
            url: '/api/auth/plan-requests',
            errors: {
                401: `Not signed in`,
            },
            signal,
        });
    }
    /**
     * Ask for a paid plan
     * No plan is on sale yet: this charges nothing and changes no limit. Asking for the same plan again changes nothing.
     * @param requestBody
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static authControllerRequestPlan(
        requestBody: {
            plan: 'PLUS' | 'AI' | 'COMPANY_25' | 'COMPANY_100' | 'COMPANY_300';
            /**
             * The limit that led to the plans, or the account page
             */
            source: 'PROFILES' | 'PARSES' | 'PRINTS' | 'AI_ACTIONS' | 'ACCOUNT' | 'EMPLOYEES' | 'MANAGERS';
        },
        signal?: AbortSignal,
    ): Promise<{
        plans: Array<{
            plan: 'PLUS' | 'AI' | 'COMPANY_25' | 'COMPANY_100' | 'COMPANY_300';
            /**
             * A month in euro cents: with VAT for a person, without it for a company
             */
            priceCents: number;
            /**
             * The user has asked for it and waits
             */
            requested: boolean;
            /**
             * When they asked; null when they do not wait for it
             */
            requestedAt: string | null;
            /**
             * Who asks for it gets a month for free; false once they have had it
             */
            freeMonth: boolean;
        }>;
        /**
         * Of use only to people of a company
         */
        companyPlans: Array<{
            plan: 'PLUS' | 'AI' | 'COMPANY_25' | 'COMPANY_100' | 'COMPANY_300';
            /**
             * A month in euro cents: with VAT for a person, without it for a company
             */
            priceCents: number;
            /**
             * The user has asked for it and waits
             */
            requested: boolean;
            /**
             * When they asked; null when they do not wait for it
             */
            requestedAt: string | null;
            /**
             * Who asks for it gets a month for free; false once they have had it
             */
            freeMonth: boolean;
        }>;
    }> {
        return __request({
            method: 'POST',
            url: '/api/auth/plan-requests',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                401: `Not signed in`,
                409: `A plan of a company, and the account has none`,
                503: `Not kept; try again`,
            },
            signal,
        });
    }
    /**
     * Write to the people who make CVKeeper
     * Signed-in users only, a few times a day, so that bots cannot flood it.
     * @param requestBody
     * @param signal Stops the request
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
        signal?: AbortSignal,
    ): Promise<void> {
        return __request({
            method: 'POST',
            url: '/api/auth/feedback',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                401: `Not signed in`,
                429: `The daily limit of the account is reached`,
            },
            signal,
        });
    }
    /**
     * What an invitation to a plan offers
     * For anyone with its link, signed in or not.
     * @param code
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static planInvitationsControllerPlanInvitation(
        code: string,
        signal?: AbortSignal,
    ): Promise<{
        plan: 'PLUS' | 'AI' | 'COMPANY_25' | 'COMPANY_100' | 'COMPANY_300';
        duration: {
            count: number;
            unit: 'DAY' | 'MONTH';
        };
        /**
         * Accept it before
         */
        expiresAt: string;
        /**
         * false when it ended, was stopped or everyone it was for came
         */
        open: boolean;
    }> {
        return __request({
            method: 'GET',
            url: '/api/auth/plan-invitations/{code}',
            path: {
                'code': code,
            },
            errors: {
                404: `No such invitation`,
                429: `Too many requests from this IP; try again in a minute`,
            },
            signal,
        });
    }
    /**
     * Accept an invitation to a plan
     * Once per person. Its time is added to what the account has: no plan gets shorter or lower. A plan of a company is accepted by its owner, or by a person without a company, who may make one then.
     * @param code
     * @param signal Stops the request
     * @returns any The plans the account has now
     * @throws ApiError
     */
    public static planInvitationsControllerAcceptPlanInvitation(
        code: string,
        signal?: AbortSignal,
    ): Promise<Array<{
        plan: 'PLUS' | 'AI' | 'COMPANY_25' | 'COMPANY_100' | 'COMPANY_300';
        /**
         * null when it has no end
         */
        endsAt: string | null;
    }>> {
        return __request({
            method: 'POST',
            url: '/api/auth/plan-invitations/{code}/accept',
            path: {
                'code': code,
            },
            errors: {
                401: `Not signed in`,
                404: `No such invitation`,
                410: `The invitation is closed`,
                503: `Not accepted; try again`,
            },
            signal,
        });
    }
    /**
     * Ask for a plan of a company
     * Without an account. It makes none and charges nothing: we answer by email.
     * @param requestBody
     * @param signal Stops the request
     * @returns void
     * @throws ApiError
     */
    public static businessRequestsControllerAddBusinessRequest(
        requestBody: {
            name: string;
            email: string;
            company: string;
            website?: string;
            /**
             * What the person does in the company
             */
            position?: string;
            /**
             * A plan of a company, by the number of employees; omit for more than the largest takes
             */
            plan?: 'PLUS' | 'AI' | 'COMPANY_25' | 'COMPANY_100' | 'COMPANY_300';
            /**
             * What cvkeeper is wanted for
             */
            tasks?: Array<'ONE_STYLE' | 'CLIENT_OFFERS' | 'TAILORING' | 'RECRUITING' | 'OTHER'>;
            comment?: string;
            /**
             * Cloudflare Turnstile token; required while the captcha is on
             */
            captchaToken?: string;
        },
        signal?: AbortSignal,
    ): Promise<void> {
        return __request({
            method: 'POST',
            url: '/api/auth/business-requests',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `Bad Request`,
                403: `Captcha check failed`,
                429: `Too many requests from this IP; try again in a minute`,
                503: `All requests of the day are taken (\`SERVICE_LIMIT_REACHED\`)`,
            },
            signal,
        });
    }
    /**
     * The accounts of the employees of the company the user owns, and open invitations
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static companyAccountsControllerList(
        signal?: AbortSignal,
    ): Promise<{
        accounts: Array<{
            /**
             * The employee it is for, as in `api`
             */
            employeeId: string;
            email: string;
            /**
             * Whether the person can sign in
             */
            active: boolean;
        }>;
        invitations: Array<{
            /**
             * The employee it is for, as in `api`
             */
            employeeId: string;
            email: string;
            expiresAt: string;
        }>;
    }> {
        return __request({
            method: 'GET',
            url: '/api/auth/company/accounts',
            signal,
        });
    }
    /**
     * Stop the account of an employee
     * Signs the person out everywhere and lets nobody sign in. Their profiles stay. Safe to repeat.
     * @param employeeId
     * @param signal Stops the request
     * @returns void
     * @throws ApiError
     */
    public static companyAccountsControllerDeactivate(
        employeeId: string,
        signal?: AbortSignal,
    ): Promise<void> {
        return __request({
            method: 'POST',
            url: '/api/auth/company/accounts/{employeeId}/deactivate',
            path: {
                'employeeId': employeeId,
            },
            errors: {
                404: `No such account`,
                503: `Not stopped; try again`,
            },
            signal,
        });
    }
    /**
     * Delete the account of an employee, the employee and all profiles
     * It cannot be undone. The email is free again.
     * @param employeeId
     * @param signal Stops the request
     * @returns void
     * @throws ApiError
     */
    public static companyAccountsControllerDelete(
        employeeId: string,
        signal?: AbortSignal,
    ): Promise<void> {
        return __request({
            method: 'DELETE',
            url: '/api/auth/company/accounts/{employeeId}',
            path: {
                'employeeId': employeeId,
            },
            errors: {
                404: `No such account`,
            },
            signal,
        });
    }
    /**
     * Invite an employee of the company the user owns, by email
     * The link works once and for 7 days; the last one of the employee stops working. It makes an account, or lets a stopped one in again.
     * @param requestBody
     * @param signal Stops the request
     * @returns void
     * @throws ApiError
     */
    public static companyInvitationsControllerSend(
        requestBody: {
            /**
             * Whom it is for, as in `api`
             */
            employeeId: string;
            email: string;
        },
        signal?: AbortSignal,
    ): Promise<void> {
        return __request({
            method: 'POST',
            url: '/api/auth/company/invitations',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                404: `No such employee`,
                429: `Over a limit of the day; without \`code\`, the employee got one within a minute`,
            },
            signal,
        });
    }
    /**
     * Cancel the invitation of an employee
     * Safe to repeat.
     * @param employeeId
     * @param signal Stops the request
     * @returns void
     * @throws ApiError
     */
    public static companyInvitationsControllerCancel(
        employeeId: string,
        signal?: AbortSignal,
    ): Promise<void> {
        return __request({
            method: 'DELETE',
            url: '/api/auth/company/invitations/{employeeId}',
            path: {
                'employeeId': employeeId,
            },
            signal,
        });
    }
    /**
     * Which company invites, and whom
     * For the person who got the link, signed in or not.
     * @param requestBody
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static companyInvitationsControllerFind(
        requestBody: {
            /**
             * The end of the link
             */
            code: string;
        },
        signal?: AbortSignal,
    ): Promise<{
        companyName: string;
        /**
         * The name the company gave the person
         */
        name: string;
        /**
         * What the person will sign in with
         */
        email: string;
        expiresAt: string;
        /**
         * Whether it lets a stopped account in again, with all it has
         */
        returning: boolean;
    }> {
        return __request({
            method: 'POST',
            url: '/api/auth/company-invitations/find',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                404: `No such invitation`,
                410: `Used, cancelled or too old`,
                429: `Too many requests from this IP; try again in a minute`,
            },
            signal,
        });
    }
    /**
     * Accept an invitation to an account of a company
     * Makes the account, which belongs to the company, and signs in to it.
     * @param requestBody
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static companyInvitationsControllerAccept(
        requestBody: {
            /**
             * The end of the link
             */
            code: string;
            /**
             * An uppercase letter, a lowercase letter and a digit, without three digits in order such as 123 or 987. At most 72 bytes in UTF-8
             */
            password: string;
            rememberMe?: boolean;
        },
        signal?: AbortSignal,
    ): Promise<{
        user: {
            id: string;
            name: string;
            email?: string;
            emailVerified?: string;
            createdAt: string;
            updatedAt: string;
        };
    }> {
        return __request({
            method: 'POST',
            url: '/api/auth/company-invitations/accept',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                404: `No such invitation`,
                410: `Used, cancelled or too old`,
                429: `Too many requests from this IP; try again in a minute`,
                503: `Not accepted; try again`,
            },
            signal,
        });
    }
}
