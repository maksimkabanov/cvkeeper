/* Written by generate-client.mjs: do not edit */
/* eslint-disable */
import { request as __request } from '../../core/request';
export class TailoringService {
    /**
     * Whether the user may tailor a profile, and how the last one goes
     * @param profileId
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static tailoringControllerStatus(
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
         * The last request for this profile, until it is dismissed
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
        /**
         * The vacancy this profile was picked for from the history: the next request for its text uses no request of the plan, even when `refusal` is there
         */
        coveredVacancyId?: string;
    }> {
        return __request({
            method: 'GET',
            url: '/api/tailorings',
            query: {
                'profileId': profileId,
            },
            signal,
        });
    }
    /**
     * Ask for edits of a profile for a vacancy
     * @param requestBody
     * @param signal Stops the request
     * @returns any Accepted: ask for the status until `job` is over. Earlier edits for this profile are gone
     * @throws ApiError
     */
    public static tailoringControllerAdd(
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
            profileId: string;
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
         * The last request for this profile, until it is dismissed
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
        /**
         * The vacancy this profile was picked for from the history: the next request for its text uses no request of the plan, even when `refusal` is there
         */
        coveredVacancyId?: string;
    }> {
        return __request({
            method: 'POST',
            url: '/api/tailorings',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                403: `A limit of the account is reached`,
                404: `No profile with this id`,
                409: `The profile was saved since, or another vacancy of the user is being read`,
                503: `Switched off, or the requests of the day are used up (\`SERVICE_LIMIT_REACHED\`)`,
            },
            signal,
        });
    }
    /**
     * The suggested edits
     * @param id
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static tailoringControllerResult(
        id: string,
        signal?: AbortSignal,
    ): Promise<{
        /**
         * `updatedAt` of the profile the edits were made for
         */
        profileUpdatedAt: string;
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
                /**
                 * HIDDEN: the profile has it where a reader would not notice
                 */
                status: 'SHOWN' | 'HIDDEN' | 'MISSING';
                /**
                 * JSON Pointers into the document of the profile
                 */
                evidence: Array<string>;
                /**
                 * For MISSING: skills almost anyone in the profession has. Ask the user before adding them
                 */
                common?: {
                    /**
                     * A JSON Pointer to the keywords of a group of skills
                     */
                    path: string;
                    keywords: Array<string>;
                };
            }>;
        };
        /**
         * The vacancy at `/api/vacancies`, unless it was deleted there: tell it which profile got the edits
         */
        vacancyId?: string;
        edits: Array<{
            /**
             * ORDER puts items of a list first, HIDE leaves out an item of highlights
             */
            kind: 'REPLACE' | 'ADD_KEYWORD' | 'ORDER' | 'HIDE';
            /**
             * A JSON Pointer: the text to replace or leave out, the list to order, or the list that gets the keyword (it may not exist yet)
             */
            path: string;
            /**
             * The text it replaces or leaves out; null for a keyword and an order
             */
            before: string | null;
            /**
             * The new text, or the keyword; empty for ORDER and HIDE
             */
            text: string;
            requirementIds: Array<string>;
            /**
             * Where the profile says it: JSON Pointers, at least one. For ORDER the items that go first, in their new order
             */
            evidence: Array<string>;
            reason: string;
        }>;
        /**
         * Wishes that could not be followed, and why
         */
        notes: Array<string>;
        /**
         * What the model made of the answers of the user, once they asked for it
         */
        wording?: {
            /**
             * After FAILED it may be asked for again
             */
            status: 'QUEUED' | 'RUNNING' | 'DONE' | 'FAILED';
            /**
             * About how long until the texts are there, until they are
             */
            secondsLeft?: number;
            /**
             * Without the answers that could not be worded
             */
            texts: Array<{
                requirementId: string;
                /**
                 * The job or project it is for
                 */
                path: string;
                /**
                 * A new item of its highlights
                 */
                text: string;
            }>;
            /**
             * `updatedAt` of the profile the paths are of
             */
            profileUpdatedAt?: string;
        };
    }> {
        return __request({
            method: 'GET',
            url: '/api/tailorings/{id}',
            path: {
                'id': id,
            },
            errors: {
                404: `No edits with this id`,
            },
            signal,
        });
    }
    /**
     * Forget a request that is over, with its edits
     * @param id
     * @param signal Stops the request
     * @returns void
     * @throws ApiError
     */
    public static tailoringControllerDismiss(
        id: string,
        signal?: AbortSignal,
    ): Promise<void> {
        return __request({
            method: 'DELETE',
            url: '/api/tailorings/{id}',
            path: {
                'id': id,
            },
            errors: {
                404: `No finished request with this id`,
            },
            signal,
        });
    }
    /**
     * Word what the user says about requirements the profile lacks
     * Once for each tailoring, without using a request of the plan. Ask for the edits until `wording` is over
     * @param id
     * @param requestBody
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static tailoringControllerWord(
        id: string,
        requestBody: {
            /**
             * `updatedAt` of the profile as the client shows it: one saved since then gets 409
             */
            updatedAt: string;
            answers: Array<{
                /**
                 * A requirement that is `MISSING`
                 */
                requirementId: string;
                /**
                 * The job or project it was done at: a JSON Pointer
                 */
                path: string;
                text: string;
            }>;
        },
        signal?: AbortSignal,
    ): Promise<{
        /**
         * `updatedAt` of the profile the edits were made for
         */
        profileUpdatedAt: string;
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
                /**
                 * HIDDEN: the profile has it where a reader would not notice
                 */
                status: 'SHOWN' | 'HIDDEN' | 'MISSING';
                /**
                 * JSON Pointers into the document of the profile
                 */
                evidence: Array<string>;
                /**
                 * For MISSING: skills almost anyone in the profession has. Ask the user before adding them
                 */
                common?: {
                    /**
                     * A JSON Pointer to the keywords of a group of skills
                     */
                    path: string;
                    keywords: Array<string>;
                };
            }>;
        };
        /**
         * The vacancy at `/api/vacancies`, unless it was deleted there: tell it which profile got the edits
         */
        vacancyId?: string;
        edits: Array<{
            /**
             * ORDER puts items of a list first, HIDE leaves out an item of highlights
             */
            kind: 'REPLACE' | 'ADD_KEYWORD' | 'ORDER' | 'HIDE';
            /**
             * A JSON Pointer: the text to replace or leave out, the list to order, or the list that gets the keyword (it may not exist yet)
             */
            path: string;
            /**
             * The text it replaces or leaves out; null for a keyword and an order
             */
            before: string | null;
            /**
             * The new text, or the keyword; empty for ORDER and HIDE
             */
            text: string;
            requirementIds: Array<string>;
            /**
             * Where the profile says it: JSON Pointers, at least one. For ORDER the items that go first, in their new order
             */
            evidence: Array<string>;
            reason: string;
        }>;
        /**
         * Wishes that could not be followed, and why
         */
        notes: Array<string>;
        /**
         * What the model made of the answers of the user, once they asked for it
         */
        wording?: {
            /**
             * After FAILED it may be asked for again
             */
            status: 'QUEUED' | 'RUNNING' | 'DONE' | 'FAILED';
            /**
             * About how long until the texts are there, until they are
             */
            secondsLeft?: number;
            /**
             * Without the answers that could not be worded
             */
            texts: Array<{
                requirementId: string;
                /**
                 * The job or project it is for
                 */
                path: string;
                /**
                 * A new item of its highlights
                 */
                text: string;
            }>;
            /**
             * `updatedAt` of the profile the paths are of
             */
            profileUpdatedAt?: string;
        };
    }> {
        return __request({
            method: 'POST',
            url: '/api/tailorings/{id}/wording',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                403: `Failed too often today`,
                404: `No edits with this id`,
                409: `The profile was saved since, or it was asked for already`,
                503: `Switched off, or the requests of the day are used up (\`SERVICE_LIMIT_REACHED\`)`,
            },
            signal,
        });
    }
    /**
     * What a manager has asked for lately, for all profiles
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static companyTailoringsControllerRecent(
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
         * Requests the company may still make today, failed ones included
         */
        attempts: number;
        /**
         * The last requests of the user, newest first; one for each profile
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
            profile: {
                id: string;
                title: string;
                project: string;
                /**
                 * The name in the resume; may be empty
                 */
                name: string;
                employee: {
                    id: string;
                    fullName: string;
                } | null;
            };
            /**
             * The title of the vacancy, once it is read; may be empty
             */
            vacancy?: string;
            /**
             * How many edits there are
             */
            edits?: number;
        }>;
    }> {
        return __request({
            method: 'GET',
            url: '/api/company/tailorings',
            errors: {
                403: `The user manages no company`,
            },
            signal,
        });
    }
    /**
     * Ask for edits of many profiles of a company for one vacancy
     * All of them or none. Earlier edits of the user for these profiles are gone
     * @param requestBody
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static companyTailoringsControllerAdd(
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
             * Each uses one request of the plan
             */
            profileIds: Array<string>;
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
         * Requests the company may still make today, failed ones included
         */
        attempts: number;
        /**
         * The last requests of the user, newest first; one for each profile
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
            profile: {
                id: string;
                title: string;
                project: string;
                /**
                 * The name in the resume; may be empty
                 */
                name: string;
                employee: {
                    id: string;
                    fullName: string;
                } | null;
            };
            /**
             * The title of the vacancy, once it is read; may be empty
             */
            vacancy?: string;
            /**
             * How many edits there are
             */
            edits?: number;
        }>;
    }> {
        return __request({
            method: 'POST',
            url: '/api/company/tailorings',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                403: `A limit of the company has no room for all of them, or the user manages no company`,
                404: `One of the profiles is not there`,
                409: `Another vacancy of the user is being read`,
                503: `Switched off, or the requests of the day are used up (\`SERVICE_LIMIT_REACHED\`)`,
            },
            signal,
        });
    }
}
