/* Written by generate-client.mjs: do not edit */
/* eslint-disable */
import { request as __request } from '../../core/request';
export class PicksService {
    /**
     * Whether the user may ask what of their history suits a vacancy, and how the last request goes
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static picksControllerStatus(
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
         * The last request that was not dismissed; earlier ones are kept for a while too
         */
        job?: {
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
        };
    }> {
        return __request({
            method: 'GET',
            url: '/api/experience/picks',
            signal,
        });
    }
    /**
     * Ask what of the history suits a vacancy
     * Uses one request of the plan, which also pays for the first tailoring to this vacancy of a resume made afterwards and named at `/api/vacancies/{id}/profiles/{profileId}`
     * @param requestBody
     * @param signal Stops the request
     * @returns any Accepted: ask for the status until `job` is over
     * @throws ApiError
     */
    public static picksControllerAdd(
        requestBody: {
            /**
             * The whole text of the vacancy
             */
            vacancy: string;
            /**
             * What to stress, the tone, the length; may be empty
             */
            wishes: string;
            /**
             * The language of the interface, for the reasons and the notes
             */
            language: 'en' | 'es' | 'ru';
            /**
             * `updatedAt` of the profile as the client shows it: one saved since then gets 409
             */
            updatedAt: string;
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
         * The last request that was not dismissed; earlier ones are kept for a while too
         */
        job?: {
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
        };
    }> {
        return __request({
            method: 'POST',
            url: '/api/experience/picks',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `The history is empty`,
                403: `A limit is reached, or an account of a company`,
                409: `The history was saved since, or another vacancy of the user is being read`,
                503: `Switched off, or the requests of the day are used up (\`SERVICE_LIMIT_REACHED\`)`,
            },
            signal,
        });
    }
    /**
     * What suits the vacancy
     * @param id
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static picksControllerResult(
        id: string,
        signal?: AbortSignal,
    ): Promise<{
        /**
         * `updatedAt` of the history the places are of
         */
        experienceUpdatedAt: string;
        vacancy: {
            title: string;
            /**
             * Empty when the vacancy does not name it
             */
            company: string;
            /**
             * ISO 639-1 code of the language it is in
             */
            language: string;
            requirements: Array<{
                id: string;
                text: string;
                kind: 'MUST' | 'NICE';
            }>;
        };
        /**
         * The vacancy at `/api/vacancies`, unless it was deleted there
         */
        vacancyId?: string;
        picks: Array<{
            /**
             * A JSON Pointer into the history: an entry, or an item of its highlights, whose entry is always there too
             */
            path: string;
            /**
             * The item, or the name of the entry (may be empty): finds it again when the history was saved since
             */
            text: string;
            /**
             * The requirements it shows
             */
            requirementIds: Array<string>;
            /**
             * May be empty
             */
            reason: string;
        }>;
    }> {
        return __request({
            method: 'GET',
            url: '/api/experience/picks/{id}',
            path: {
                'id': id,
            },
            errors: {
                404: `No picks with this id`,
            },
            signal,
        });
    }
    /**
     * Forget a request that is over, with its picks
     * @param id
     * @param signal Stops the request
     * @returns void
     * @throws ApiError
     */
    public static picksControllerDismiss(
        id: string,
        signal?: AbortSignal,
    ): Promise<void> {
        return __request({
            method: 'DELETE',
            url: '/api/experience/picks/{id}',
            path: {
                'id': id,
            },
            errors: {
                404: `No finished request with this id`,
            },
            signal,
        });
    }
}
