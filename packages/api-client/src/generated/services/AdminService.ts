/* Written by generate-client.mjs: do not edit */
/* eslint-disable */
import { request as __request } from '../../core/request';
export class AdminService {
    /**
     * How far people get, by day or week
     * Visits of the site, then the accounts made in a period and how many of them took each step since. Only totals.
     * @param by
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static adminControllerStepsPage(
        by: 'day' | 'week',
        signal?: AbortSignal,
    ): Promise<{
        /**
         * Newest first
         */
        rows: Array<{
            /**
             * First day of the period, in UTC
             */
            from: string;
            /**
             * Visits of the site, not people; null: not counted yet then
             */
            visits: number | null;
            /**
             * Openings of the sign-up form; null: not counted yet then
             */
            signUpForms: number | null;
            /**
             * Accounts made, deleted ones too
             */
            accounts: number;
            /**
             * Of them: the email is confirmed
             */
            confirmed: number;
            /**
             * Of them: has a profile now
             */
            profiles: number;
            /**
             * Of them: imported a file
             */
            imports: number;
            /**
             * Of them: made a PDF
             */
            prints: number;
            /**
             * Of them: known to have come back a week after the sign-up or later; null: a week has not passed for all
             */
            returned: number | null;
        }>;
        /**
         * Where the visits of all rows came from, most first
         */
        sources: Array<{
            source: string;
            visits: number;
        }>;
    }> {
        return __request({
            method: 'GET',
            url: '/api/auth/admin/steps',
            query: {
                'by': by,
            },
            errors: {
                403: `The account is not an admin`,
            },
            signal,
        });
    }
    /**
     * Accounts for the admin, newest first, with search
     * @param limit Most items to return
     * @param cursor `nextCursor` of the previous page; omit for the first page
     * @param search Part of the name or the email, in any case
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static adminControllerUsers(
        limit: number = 50,
        cursor?: string,
        search?: string,
        signal?: AbortSignal,
    ): Promise<{
        items: Array<{
            id: string;
            name: string;
            email?: string;
            emailVerified?: string;
            features: Array<'PROFILE_JSON'>;
            sharingBlockedAt?: string;
            createdAt: string;
            /**
             * The plans it has now, or its company when it owns one, the best first: that one counts, the next takes over when it ends. Empty: Free.
             */
            plans: Array<{
                plan: 'PLUS' | 'AI' | 'COMPANY_25' | 'COMPANY_100' | 'COMPANY_300';
                /**
                 * null when it has no end
                 */
                endsAt: string | null;
            }>;
            /**
             * Absent for an individual; null when the api did not answer: `plans` may be of both kinds then
             */
            company?: {
                name: string;
                /**
                 * Only the owner is given a plan for it
                 */
                owner: boolean;
            } | null;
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
        return __request({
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
            signal,
        });
    }
    /**
     * Start the limits over time of an account anew
     * Prints and files read into a profile. Not the number of profiles, nor the limits of emails and feedback.
     * @param id
     * @param signal Stops the request
     * @returns void
     * @throws ApiError
     */
    public static adminControllerResetLimits(
        id: string,
        signal?: AbortSignal,
    ): Promise<void> {
        return __request({
            method: 'POST',
            url: '/api/auth/admin/users/{id}/reset-limits',
            path: {
                'id': id,
            },
            errors: {
                403: `The account is not an admin`,
                404: `No such account`,
            },
            signal,
        });
    }
    /**
     * Stop an account from sharing resumes
     * Its links open for nobody and it cannot make new ones.
     * @param id
     * @param signal Stops the request
     * @returns void
     * @throws ApiError
     */
    public static adminControllerBlockSharing(
        id: string,
        signal?: AbortSignal,
    ): Promise<void> {
        return __request({
            method: 'PUT',
            url: '/api/auth/admin/users/{id}/sharing-block',
            path: {
                'id': id,
            },
            errors: {
                403: `The account is not an admin`,
                404: `No such account`,
            },
            signal,
        });
    }
    /**
     * Allow an account to share resumes again
     * The links it had open again.
     * @param id
     * @param signal Stops the request
     * @returns void
     * @throws ApiError
     */
    public static adminControllerAllowSharing(
        id: string,
        signal?: AbortSignal,
    ): Promise<void> {
        return __request({
            method: 'DELETE',
            url: '/api/auth/admin/users/{id}/sharing-block',
            path: {
                'id': id,
            },
            errors: {
                403: `The account is not an admin`,
                404: `No such account`,
            },
            signal,
        });
    }
    /**
     * Set which rare tools an account has
     * In place of those it had. An empty list takes all away.
     * @param id
     * @param requestBody
     * @param signal Stops the request
     * @returns void
     * @throws ApiError
     */
    public static adminControllerSetFeatures(
        id: string,
        requestBody: {
            features: Array<'PROFILE_JSON'>;
        },
        signal?: AbortSignal,
    ): Promise<void> {
        return __request({
            method: 'PUT',
            url: '/api/auth/admin/users/{id}/features',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                403: `The account is not an admin`,
                404: `No such account`,
            },
            signal,
        });
    }
    /**
     * Give an account a plan, free of charge
     * In place of any plan it had. Nothing is charged at its end. The owner of a company gets a plan for the company.
     * @param id
     * @param requestBody
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static adminControllerGivePlan(
        id: string,
        requestBody: {
            plan: 'PLUS' | 'AI' | 'COMPANY_25' | 'COMPANY_100' | 'COMPANY_300';
            /**
             * From now on; without it the plan has no end
             */
            duration?: {
                count: number;
                unit: 'DAY' | 'MONTH';
            };
        },
        signal?: AbortSignal,
    ): Promise<Array<{
        plan: 'PLUS' | 'AI' | 'COMPANY_25' | 'COMPANY_100' | 'COMPANY_300';
        /**
         * null when it has no end
         */
        endsAt: string | null;
    }>> {
        return __request({
            method: 'PUT',
            url: '/api/auth/admin/users/{id}/plan',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                403: `The account is not an admin`,
                404: `No such account`,
                503: `Not given; try again`,
            },
            signal,
        });
    }
    /**
     * Take the plan of an account away
     * It has Free then. Nothing is deleted: what is above the limits stays.
     * @param id
     * @param plan The plan the admin saw: tells one of a company from others
     * @param signal Stops the request
     * @returns void
     * @throws ApiError
     */
    public static adminControllerTakePlanAway(
        id: string,
        plan: 'PLUS' | 'AI' | 'COMPANY_25' | 'COMPANY_100' | 'COMPANY_300',
        signal?: AbortSignal,
    ): Promise<void> {
        return __request({
            method: 'DELETE',
            url: '/api/auth/admin/users/{id}/plan',
            path: {
                'id': id,
            },
            query: {
                'plan': plan,
            },
            errors: {
                403: `The account is not an admin`,
                404: `No such account`,
                503: `Not taken; try again`,
            },
            signal,
        });
    }
    /**
     * Open requests for paid plans, newest first
     * @param limit Most items to return
     * @param cursor `nextCursor` of the previous page; omit for the first page
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static adminControllerPlanRequestsPage(
        limit: number = 50,
        cursor?: string,
        signal?: AbortSignal,
    ): Promise<{
        items: Array<{
            id: string;
            priceCents: number;
            createdAt: string;
            plan: 'PLUS' | 'AI' | 'COMPANY_25' | 'COMPANY_100' | 'COMPANY_300';
            source: 'PROFILES' | 'PARSES' | 'PRINTS' | 'ACCOUNT' | 'EMPLOYEES' | 'MANAGERS';
            name: string;
            email: string;
            /**
             * The plans the person, or their company, has now, the best first. Empty: Free.
             */
            plans: Array<{
                plan: 'PLUS' | 'AI' | 'COMPANY_25' | 'COMPANY_100' | 'COMPANY_300';
                /**
                 * null when it has no end
                 */
                endsAt: string | null;
            }>;
            /**
             * Who to give the plan: the person, or the owner of their company; null when it is not known now
             */
            holder: {
                id: string;
                email: string;
                /**
                 * The company it owns, whose plan it is; null for an individual
                 */
                company: string | null;
            } | null;
        }>;
        /**
         * Pass as `cursor` for the next page; null on the last one
         */
        nextCursor: string | null;
        /**
         * Open requests of each plan, on every page together
         */
        totals: Array<{
            plan: 'PLUS' | 'AI' | 'COMPANY_25' | 'COMPANY_100' | 'COMPANY_300';
            count: number;
        }>;
    }> {
        return __request({
            method: 'GET',
            url: '/api/auth/admin/plan-requests',
            query: {
                'limit': limit,
                'cursor': cursor,
            },
            errors: {
                403: `The account is not an admin`,
            },
            signal,
        });
    }
    /**
     * Companies that ask for a plan, newest first
     * @param limit Most items to return
     * @param cursor `nextCursor` of the previous page; omit for the first page
     * @param state Omit for all of them
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static adminControllerBusinessRequestsPage(
        limit: number = 50,
        cursor?: string,
        state?: 'waiting' | 'answered',
        signal?: AbortSignal,
    ): Promise<{
        items: Array<{
            id: string;
            name: string;
            email: string;
            company: string;
            /**
             * As typed
             */
            website: string | null;
            position: string | null;
            /**
             * null: more employees than the largest plan takes
             */
            plan: 'PLUS' | 'AI' | 'COMPANY_25' | 'COMPANY_100' | 'COMPANY_300' | null;
            /**
             * A month in euro cents without VAT, as shown on the day of the request
             */
            priceCents: number | null;
            tasks: Array<'ONE_STYLE' | 'CLIENT_OFFERS' | 'TAILORING' | 'RECRUITING' | 'OTHER'>;
            comment: string | null;
            /**
             * Language of the page it was sent from
             */
            language: string;
            createdAt: string;
            answeredAt: string | null;
        }>;
        /**
         * Pass as `cursor` for the next page; null on the last one
         */
        nextCursor: string | null;
        /**
         * Not answered yet, whatever the query asks for
         */
        waiting: number;
    }> {
        return __request({
            method: 'GET',
            url: '/api/auth/admin/business-requests',
            query: {
                'limit': limit,
                'cursor': cursor,
                'state': state,
            },
            errors: {
                403: `The account is not an admin`,
            },
            signal,
        });
    }
    /**
     * Mark a request as answered, or as waiting again
     * @param id
     * @param requestBody
     * @param signal Stops the request
     * @returns void
     * @throws ApiError
     */
    public static adminControllerMarkBusinessRequest(
        id: string,
        requestBody: {
            /**
             * false: it waits for an answer again
             */
            answered: boolean;
        },
        signal?: AbortSignal,
    ): Promise<void> {
        return __request({
            method: 'PATCH',
            url: '/api/auth/admin/business-requests/{id}',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                403: `The account is not an admin`,
                404: `No such request`,
            },
            signal,
        });
    }
    /**
     * Delete a request, as when the person asks for it
     * @param id
     * @param signal Stops the request
     * @returns void
     * @throws ApiError
     */
    public static adminControllerDeleteBusinessRequest(
        id: string,
        signal?: AbortSignal,
    ): Promise<void> {
        return __request({
            method: 'DELETE',
            url: '/api/auth/admin/business-requests/{id}',
            path: {
                'id': id,
            },
            errors: {
                403: `The account is not an admin`,
            },
            signal,
        });
    }
    /**
     * Make a link that gives a plan for a time
     * @param requestBody
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static adminControllerAddPlanInvitation(
        requestBody: {
            plan: 'PLUS' | 'AI' | 'COMPANY_25' | 'COMPANY_100' | 'COMPANY_300';
            /**
             * How long each person gets the plan for
             */
            duration: {
                count: number;
                unit: 'DAY' | 'MONTH';
            };
            maxUses: number;
            /**
             * How long the link can be accepted, from now on
             */
            openFor: {
                count: number;
                unit: 'DAY' | 'MONTH';
            };
        },
        signal?: AbortSignal,
    ): Promise<{
        id: string;
        code: string;
        plan: 'PLUS' | 'AI' | 'COMPANY_25' | 'COMPANY_100' | 'COMPANY_300';
        maxUses: number;
        uses: number;
        expiresAt: string;
        createdAt: string;
        duration: {
            count: number;
            unit: 'DAY' | 'MONTH';
        };
        revokedAt: string | null;
    }> {
        return __request({
            method: 'POST',
            url: '/api/auth/admin/plan-invitations',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                403: `The account is not an admin`,
                409: `A plan of a company while companies are off`,
            },
            signal,
        });
    }
    /**
     * Links that give a plan, newest first
     * @param limit Most items to return
     * @param cursor `nextCursor` of the previous page; omit for the first page
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static adminControllerPlanInvitationsPage(
        limit: number = 50,
        cursor?: string,
        signal?: AbortSignal,
    ): Promise<{
        items: Array<{
            id: string;
            code: string;
            plan: 'PLUS' | 'AI' | 'COMPANY_25' | 'COMPANY_100' | 'COMPANY_300';
            maxUses: number;
            uses: number;
            expiresAt: string;
            createdAt: string;
            duration: {
                count: number;
                unit: 'DAY' | 'MONTH';
            };
            revokedAt: string | null;
        }>;
        /**
         * Pass as `cursor` for the next page; null on the last one
         */
        nextCursor: string | null;
    }> {
        return __request({
            method: 'GET',
            url: '/api/auth/admin/plan-invitations',
            query: {
                'limit': limit,
                'cursor': cursor,
            },
            errors: {
                403: `The account is not an admin`,
            },
            signal,
        });
    }
    /**
     * Stop a link that gives a plan
     * Who accepted it before keeps the plan.
     * @param id
     * @param signal Stops the request
     * @returns void
     * @throws ApiError
     */
    public static adminControllerRevokePlanInvitation(
        id: string,
        signal?: AbortSignal,
    ): Promise<void> {
        return __request({
            method: 'DELETE',
            url: '/api/auth/admin/plan-invitations/{id}',
            path: {
                'id': id,
            },
            errors: {
                403: `The account is not an admin`,
                404: `No such invitation`,
            },
            signal,
        });
    }
    /**
     * What users wrote to us, newest first
     * @param limit Most items to return
     * @param cursor `nextCursor` of the previous page; omit for the first page
     * @param state Omit for all of it
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static adminControllerFeedbackPage(
        limit: number = 50,
        cursor?: string,
        state?: 'open' | 'fixed',
        signal?: AbortSignal,
    ): Promise<{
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
        return __request({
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
            signal,
        });
    }
    /**
     * Mark feedback as fixed, or open it again
     * @param id
     * @param requestBody
     * @param signal Stops the request
     * @returns void
     * @throws ApiError
     */
    public static adminControllerMarkFeedback(
        id: string,
        requestBody: {
            /**
             * false opens it again
             */
            fixed: boolean;
        },
        signal?: AbortSignal,
    ): Promise<void> {
        return __request({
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
            signal,
        });
    }
}
