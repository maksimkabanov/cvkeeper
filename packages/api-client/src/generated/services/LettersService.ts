/* Written by generate-client.mjs: do not edit */
/* eslint-disable */
import { request as __request } from '../../core/request';
export class LettersService {
    /**
     * The cover letters for a profile, and whether another is possible
     * @param profileId
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static lettersControllerOf(
        profileId: string,
        signal?: AbortSignal,
    ): Promise<{
        /**
         * False when tailoring is switched off, or the company of an employee does not offer it
         */
        enabled: boolean;
        /**
         * Uses the user has in a period
         */
        limit: number;
        /**
         * Length of the period in days
         */
        days: number;
        /**
         * Uses the user still has now
         */
        remaining: number;
        /**
         * When the whole limit is available again, if any of it is used
         */
        renewsAt?: string;
        /**
         * When the next use is possible, if none is now
         */
        availableAt?: string;
        /**
         * The limit that would refuse a vacancy now, if one would
         */
        refusal?: {
            statusCode: number;
            message: string;
            code: 'LIMIT_REACHED';
            metric: 'profiles' | 'links' | 'parses' | 'parseAttempts' | 'aiActions' | 'aiAttempts' | 'prints' | 'sharedPrints' | 'employees' | 'managers' | 'offers' | 'names';
            limit: number;
            /**
             * When a limit over time allows the next use
             */
            availableAt?: string;
            /**
             * To an employee: what is used up is of the company, not their own share
             */
            ofCompany?: boolean;
        };
        /**
         * The letters of the profile that are kept, newest first
         */
        items: Array<{
            id: string;
            status: 'QUEUED' | 'RUNNING' | 'DONE' | 'FAILED';
            /**
             * About how long until the edits are there, until they are
             */
            secondsLeft?: number;
            /**
             * Why there are no edits; FAILED when the text is not to blame
             */
            problem?: 'NOT_A_VACANCY' | 'TOO_LONG' | 'REFUSED' | 'FAILED';
            createdAt: string;
            /**
             * The title of the vacancy, once it is read; may be empty
             */
            title?: string;
            /**
             * The company of the vacancy, once it is read; may be empty
             */
            company?: string;
        }>;
    }> {
        return __request({
            method: 'GET',
            url: '/api/letters',
            query: {
                'profileId': profileId,
            },
            signal,
        });
    }
    /**
     * Ask for a cover letter for a vacancy, as one AI action
     * @param requestBody
     * @param signal Stops the request
     * @returns any Accepted: ask for the letters until the first one is over
     * @throws ApiError
     */
    public static lettersControllerAdd(
        requestBody: {
            /**
             * The whole text of the vacancy
             */
            vacancy: string;
            /**
             * What to stress, the tone, the length; may be empty
             */
            wishes: string;
            profileId: string;
        },
        signal?: AbortSignal,
    ): Promise<{
        /**
         * False when tailoring is switched off, or the company of an employee does not offer it
         */
        enabled: boolean;
        /**
         * Uses the user has in a period
         */
        limit: number;
        /**
         * Length of the period in days
         */
        days: number;
        /**
         * Uses the user still has now
         */
        remaining: number;
        /**
         * When the whole limit is available again, if any of it is used
         */
        renewsAt?: string;
        /**
         * When the next use is possible, if none is now
         */
        availableAt?: string;
        /**
         * The limit that would refuse a vacancy now, if one would
         */
        refusal?: {
            statusCode: number;
            message: string;
            code: 'LIMIT_REACHED';
            metric: 'profiles' | 'links' | 'parses' | 'parseAttempts' | 'aiActions' | 'aiAttempts' | 'prints' | 'sharedPrints' | 'employees' | 'managers' | 'offers' | 'names';
            limit: number;
            /**
             * When a limit over time allows the next use
             */
            availableAt?: string;
            /**
             * To an employee: what is used up is of the company, not their own share
             */
            ofCompany?: boolean;
        };
        /**
         * The letters of the profile that are kept, newest first
         */
        items: Array<{
            id: string;
            status: 'QUEUED' | 'RUNNING' | 'DONE' | 'FAILED';
            /**
             * About how long until the edits are there, until they are
             */
            secondsLeft?: number;
            /**
             * Why there are no edits; FAILED when the text is not to blame
             */
            problem?: 'NOT_A_VACANCY' | 'TOO_LONG' | 'REFUSED' | 'FAILED';
            createdAt: string;
            /**
             * The title of the vacancy, once it is read; may be empty
             */
            title?: string;
            /**
             * The company of the vacancy, once it is read; may be empty
             */
            company?: string;
        }>;
    }> {
        return __request({
            method: 'POST',
            url: '/api/letters',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                403: `A limit of the account is reached`,
                404: `No profile with this id`,
                409: `Another letter of the user is being written`,
                503: `Switched off, or the requests of the day are used up (\`SERVICE_LIMIT_REACHED\`)`,
            },
            signal,
        });
    }
    /**
     * The vacancy the user sent last, for edits or for a letter
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static lettersControllerLastVacancy(
        signal?: AbortSignal,
    ): Promise<{
        /**
         * The vacancy the user asked about last, while it is kept; else empty
         */
        text: string;
    }> {
        return __request({
            method: 'GET',
            url: '/api/letters/last-vacancy',
            signal,
        });
    }
    /**
     * A letter that is written
     * @param id
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static lettersControllerLetter(
        id: string,
        signal?: AbortSignal,
    ): Promise<{
        text: string;
        id: string;
        /**
         * The title of the vacancy; may be empty
         */
        title: string;
        /**
         * The company of the vacancy; may be empty
         */
        company: string;
        /**
         * Technologies the letter named when it was written, and the profile does not
         */
        toCheck: Array<string>;
    }> {
        return __request({
            method: 'GET',
            url: '/api/letters/{id}',
            path: {
                'id': id,
            },
            errors: {
                404: `No letter with this id`,
            },
            signal,
        });
    }
    /**
     * Keep what the user made of a letter
     * @param id
     * @param requestBody
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static lettersControllerChange(
        id: string,
        requestBody: {
            text: string;
        },
        signal?: AbortSignal,
    ): Promise<{
        text: string;
        id: string;
        /**
         * The title of the vacancy; may be empty
         */
        title: string;
        /**
         * The company of the vacancy; may be empty
         */
        company: string;
        /**
         * Technologies the letter named when it was written, and the profile does not
         */
        toCheck: Array<string>;
    }> {
        return __request({
            method: 'PATCH',
            url: '/api/letters/{id}',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                404: `No letter with this id`,
            },
            signal,
        });
    }
    /**
     * Delete a letter, or a request that failed
     * @param id
     * @param signal Stops the request
     * @returns void
     * @throws ApiError
     */
    public static lettersControllerDismiss(
        id: string,
        signal?: AbortSignal,
    ): Promise<void> {
        return __request({
            method: 'DELETE',
            url: '/api/letters/{id}',
            path: {
                'id': id,
            },
            errors: {
                404: `No finished letter with this id`,
            },
            signal,
        });
    }
}
