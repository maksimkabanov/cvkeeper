/* Written by generate-client.mjs: do not edit */
/* eslint-disable */
import { request as __request } from '../../core/request';
export class EmployeesService {
    /**
     * A page of the employees of the company, by name
     * @param limit Most items to return
     * @param cursor `nextCursor` of the previous page; omit for the first page
     * @param q Only those whose name or email has every word of this text, in any order, case and accents ignored
     * @param status
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static employeesControllerFindPage(
        limit: number = 50,
        cursor?: string,
        q?: string,
        status?: 'none' | 'noAccount' | 'invited' | 'active' | 'stopped',
        signal?: AbortSignal,
    ): Promise<{
        items: Array<{
            id: string;
            fullName: string;
            email: string | null;
            createdAt: string;
            /**
             * How many profiles the company has of them
             */
            profiles: number;
            /**
             * How often they have tailored at the cost of the company in their running period
             */
            tailored: number;
            /**
             * Whether the company made an account for them
             */
            hasAccount: boolean;
            /**
             * Whether they work on the profiles of the company
             */
            manages: boolean;
            /**
             * Of their account. For who is not the owner only `active` and `noAccount`
             */
            status: 'none' | 'noAccount' | 'invited' | 'active' | 'stopped';
            /**
             * The email of the open invitation or of the account. Only for the owner
             */
            accountEmail: string | null;
            /**
             * The email of a stopped account: only this one can be invited back. Only for the owner
             */
            fixedEmail: string | null;
            /**
             * Until when the invitation can be accepted. Only for the owner
             */
            invitedUntil: string | null;
        }>;
        /**
         * The cursor of the next page; null on the last one
         */
        nextCursor: string | null;
        /**
         * How many employees the company has, whatever is searched for
         */
        total: number;
        /**
         * How many of all employees have each status, without the empty
         */
        statuses: Array<{
            status: 'none' | 'noAccount' | 'invited' | 'active' | 'stopped';
            count: number;
        }>;
        /**
         * How many employees the company may have
         */
        limit: number;
    }> {
        return __request({
            method: 'GET',
            url: '/api/company/employees',
            query: {
                'limit': limit,
                'cursor': cursor,
                'q': q,
                'status': status,
            },
            errors: {
                400: `Invalid page parameters`,
                403: `The user manages no company`,
            },
            signal,
        });
    }
    /**
     * Add an employee
     * @param requestBody
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static employeesControllerCreate(
        requestBody: {
            fullName: string;
            /**
             * The work email; null for none
             */
            email?: string | null;
        },
        signal?: AbortSignal,
    ): Promise<{
        id: string;
        fullName: string;
        email: string | null;
        createdAt: string;
        /**
         * How many profiles the company has of them
         */
        profiles: number;
        /**
         * How often they have tailored at the cost of the company in their running period
         */
        tailored: number;
        /**
         * Whether the company made an account for them
         */
        hasAccount: boolean;
        /**
         * Whether they work on the profiles of the company
         */
        manages: boolean;
        /**
         * Of their account. For who is not the owner only `active` and `noAccount`
         */
        status: 'none' | 'noAccount' | 'invited' | 'active' | 'stopped';
        /**
         * The email of the open invitation or of the account. Only for the owner
         */
        accountEmail: string | null;
        /**
         * The email of a stopped account: only this one can be invited back. Only for the owner
         */
        fixedEmail: string | null;
        /**
         * Until when the invitation can be accepted. Only for the owner
         */
        invitedUntil: string | null;
    }> {
        return __request({
            method: 'POST',
            url: '/api/company/employees',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                403: `The user manages no company, or it has as many employees as it may have`,
            },
            signal,
        });
    }
    /**
     * All employees a search finds, by name, to select them
     * @param q Only those whose name or email has every word of this text, in any order, case and accents ignored
     * @param status
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static employeesControllerFindAll(
        q?: string,
        status?: 'none' | 'noAccount' | 'invited' | 'active' | 'stopped',
        signal?: AbortSignal,
    ): Promise<{
        items: Array<{
            id: string;
            fullName: string;
            email: string | null;
            createdAt: string;
            /**
             * How many profiles the company has of them
             */
            profiles: number;
            /**
             * How often they have tailored at the cost of the company in their running period
             */
            tailored: number;
            /**
             * Whether the company made an account for them
             */
            hasAccount: boolean;
            /**
             * Whether they work on the profiles of the company
             */
            manages: boolean;
            /**
             * Of their account. For who is not the owner only `active` and `noAccount`
             */
            status: 'none' | 'noAccount' | 'invited' | 'active' | 'stopped';
            /**
             * The email of the open invitation or of the account. Only for the owner
             */
            accountEmail: string | null;
            /**
             * The email of a stopped account: only this one can be invited back. Only for the owner
             */
            fixedEmail: string | null;
            /**
             * Until when the invitation can be accepted. Only for the owner
             */
            invitedUntil: string | null;
        }>;
    }> {
        return __request({
            method: 'GET',
            url: '/api/company/employees/all',
            query: {
                'q': q,
                'status': status,
            },
            errors: {
                403: `The user manages no company`,
            },
            signal,
        });
    }
    /**
     * How much employees may tailor, and have
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static employeesControllerTailoring(
        signal?: AbortSignal,
    ): Promise<{
        /**
         * Whether the plan of the company includes it; the setting is kept without one
         */
        available: boolean;
        /**
         * As set by the owner; 0 while it is off
         */
        perEmployee: number;
        /**
         * What all employees together may use of the AI actions
         */
        together: {
            limit: number;
            days: number;
            used: number;
        };
    }> {
        return __request({
            method: 'GET',
            url: '/api/company/employees/tailoring',
            errors: {
                403: `The user manages no company`,
            },
            signal,
        });
    }
    /**
     * Let employees tailor their profiles, or no longer
     * The company pays with its AI actions. It works while the company has a paid plan.
     * @param requestBody
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static employeesControllerSetTailoring(
        requestBody: {
            /**
             * How many resumes each employee may tailor in `days`; 0: none
             */
            perEmployee: number;
        },
        signal?: AbortSignal,
    ): Promise<{
        /**
         * Whether the plan of the company includes it; the setting is kept without one
         */
        available: boolean;
        /**
         * As set by the owner; 0 while it is off
         */
        perEmployee: number;
        /**
         * What all employees together may use of the AI actions
         */
        together: {
            limit: number;
            days: number;
            used: number;
        };
    }> {
        return __request({
            method: 'PUT',
            url: '/api/company/employees/tailoring',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                403: `The user is not the owner`,
            },
            signal,
        });
    }
    /**
     * Add the employees of a list, all or none
     * Who has the email of an employee already is left out. People without an email are always added, as names may repeat. Nobody is changed, deleted or invited.
     * @param requestBody
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static employeesControllerAddMany(
        requestBody: {
            employees: Array<{
                fullName: string;
                /**
                 * The work email; null for none
                 */
                email?: string | null;
            }>;
        },
        signal?: AbortSignal,
    ): Promise<{
        /**
         * How many were added: the others have an email already known
         */
        added: number;
    }> {
        return __request({
            method: 'POST',
            url: '/api/company/employees/batch',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                403: `The user manages no company, or they are more than it may have: nobody is added`,
            },
            signal,
        });
    }
    /**
     * The employees who may be among the people of a list, by name
     * By the email or by the name, in any alphabet. Nothing is stored or changed.
     * @param requestBody
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static employeesControllerAlike(
        requestBody: {
            people: Array<{
                name?: string;
                /**
                 * As it stands there, so not always an address
                 */
                email?: string;
            }>;
            /**
             * Employees who are answered too, while they are there
             */
            ids: Array<string>;
        },
        signal?: AbortSignal,
    ): Promise<{
        items: Array<{
            id: string;
            fullName: string;
            email: string | null;
            createdAt: string;
            /**
             * How many profiles the company has of them
             */
            profiles: number;
            /**
             * How often they have tailored at the cost of the company in their running period
             */
            tailored: number;
            /**
             * Whether the company made an account for them
             */
            hasAccount: boolean;
            /**
             * Whether they work on the profiles of the company
             */
            manages: boolean;
            /**
             * Of their account. For who is not the owner only `active` and `noAccount`
             */
            status: 'none' | 'noAccount' | 'invited' | 'active' | 'stopped';
            /**
             * The email of the open invitation or of the account. Only for the owner
             */
            accountEmail: string | null;
            /**
             * The email of a stopped account: only this one can be invited back. Only for the owner
             */
            fixedEmail: string | null;
            /**
             * Until when the invitation can be accepted. Only for the owner
             */
            invitedUntil: string | null;
        }>;
        /**
         * How many employees the company has, whatever is searched for
         */
        total: number;
        /**
         * How many employees the company may have
         */
        limit: number;
    }> {
        return __request({
            method: 'POST',
            url: '/api/company/employees/alike',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                403: `The user manages no company`,
            },
            signal,
        });
    }
    /**
     * Which of the profiles have no employee, newest first
     * Nothing is stored or changed.
     * @param requestBody
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static employeesControllerProfilesWithout(
        requestBody: {
            /**
             * Those that are gone, or have an employee, are left out
             */
            profileIds: Array<string>;
        },
        signal?: AbortSignal,
    ): Promise<Array<{
        id: string;
        title: string;
        /**
         * Whom the resume names
         */
        name: string | null;
        /**
         * As the resume has it: it may be no address at all
         */
        email: string | null;
    }>> {
        return __request({
            method: 'POST',
            url: '/api/company/employees/missing',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                403: `The user manages no company`,
            },
            signal,
        });
    }
    /**
     * Give profiles without an employee to new or known employees
     * All or none. A new one with the email of an employee is that employee. The employees do not see the profiles, and nobody is invited.
     * @param requestBody
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static employeesControllerAssignProfiles(
        requestBody: {
            people: Array<{
                /**
                 * Those that are gone, or have an employee by now, are left out
                 */
                profileIds: Array<string>;
                /**
                 * An employee of the company; else `newEmployee` is needed
                 */
                employeeId?: string;
                newEmployee?: {
                    fullName: string;
                    /**
                     * The work email; null for none
                     */
                    email?: string | null;
                };
            }>;
        },
        signal?: AbortSignal,
    ): Promise<{
        /**
         * How many employees were added
         */
        added: number;
        /**
         * The version of these profiles now
         */
        updatedAt: string;
        profiles: Array<{
            id: string;
            /**
             * Whose resume it is now
             */
            employeeId: string;
            /**
             * Its version until now: who has this one open has missed nothing else
             */
            before: string;
        }>;
    }> {
        return __request({
            method: 'POST',
            url: '/api/company/employees/from-profiles',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `A profile is named twice, or an employee is not there`,
                403: `The user manages no company, or the new ones are more than it may have`,
                404: `All of the profiles are gone or have an employee by now`,
            },
            signal,
        });
    }
    /**
     * An employee of the company
     * @param id
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static employeesControllerFindOne(
        id: string,
        signal?: AbortSignal,
    ): Promise<{
        id: string;
        fullName: string;
        email: string | null;
        createdAt: string;
        /**
         * How many profiles the company has of them
         */
        profiles: number;
        /**
         * How often they have tailored at the cost of the company in their running period
         */
        tailored: number;
        /**
         * Whether the company made an account for them
         */
        hasAccount: boolean;
        /**
         * Whether they work on the profiles of the company
         */
        manages: boolean;
        /**
         * Of their account. For who is not the owner only `active` and `noAccount`
         */
        status: 'none' | 'noAccount' | 'invited' | 'active' | 'stopped';
        /**
         * The email of the open invitation or of the account. Only for the owner
         */
        accountEmail: string | null;
        /**
         * The email of a stopped account: only this one can be invited back. Only for the owner
         */
        fixedEmail: string | null;
        /**
         * Until when the invitation can be accepted. Only for the owner
         */
        invitedUntil: string | null;
    }> {
        return __request({
            method: 'GET',
            url: '/api/company/employees/{id}',
            path: {
                'id': id,
            },
            errors: {
                403: `The user manages no company`,
                404: `No such employee`,
            },
            signal,
        });
    }
    /**
     * Change the name or the email of an employee
     * @param id
     * @param requestBody
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static employeesControllerUpdate(
        id: string,
        requestBody: {
            fullName?: string;
            /**
             * The work email; null for none
             */
            email?: string | null;
        },
        signal?: AbortSignal,
    ): Promise<{
        id: string;
        fullName: string;
        email: string | null;
        createdAt: string;
        /**
         * How many profiles the company has of them
         */
        profiles: number;
        /**
         * How often they have tailored at the cost of the company in their running period
         */
        tailored: number;
        /**
         * Whether the company made an account for them
         */
        hasAccount: boolean;
        /**
         * Whether they work on the profiles of the company
         */
        manages: boolean;
        /**
         * Of their account. For who is not the owner only `active` and `noAccount`
         */
        status: 'none' | 'noAccount' | 'invited' | 'active' | 'stopped';
        /**
         * The email of the open invitation or of the account. Only for the owner
         */
        accountEmail: string | null;
        /**
         * The email of a stopped account: only this one can be invited back. Only for the owner
         */
        fixedEmail: string | null;
        /**
         * Until when the invitation can be accepted. Only for the owner
         */
        invitedUntil: string | null;
    }> {
        return __request({
            method: 'PATCH',
            url: '/api/company/employees/{id}',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                404: `No such employee`,
            },
            signal,
        });
    }
    /**
     * Delete an employee with all their profiles
     * It cannot be undone. Links to the profiles close.
     * @param id
     * @param signal Stops the request
     * @returns void
     * @throws ApiError
     */
    public static employeesControllerRemove(
        id: string,
        signal?: AbortSignal,
    ): Promise<void> {
        return __request({
            method: 'DELETE',
            url: '/api/company/employees/{id}',
            path: {
                'id': id,
            },
            errors: {
                404: `No such employee`,
                409: `The employee has an account (\`EMPLOYEE_HAS_ACCOUNT\`): the owner deletes both together`,
            },
            signal,
        });
    }
    /**
     * Let an employee work on the profiles of the company
     * Only the owner decides it. Safe to repeat.
     * @param id
     * @param signal Stops the request
     * @returns void
     * @throws ApiError
     */
    public static employeesControllerAddManager(
        id: string,
        signal?: AbortSignal,
    ): Promise<void> {
        return __request({
            method: 'PUT',
            url: '/api/company/employees/{id}/manager',
            path: {
                'id': id,
            },
            errors: {
                403: `The user is not the owner, or the company has as many managers as it may (\`LIMIT_REACHED\`)`,
                404: `No such employee`,
                409: `The employee has no account, or it is stopped`,
            },
            signal,
        });
    }
    /**
     * Take that permission back
     * The account stays, and so do the profiles and links they made.
     * @param id
     * @param signal Stops the request
     * @returns void
     * @throws ApiError
     */
    public static employeesControllerRemoveManager(
        id: string,
        signal?: AbortSignal,
    ): Promise<void> {
        return __request({
            method: 'DELETE',
            url: '/api/company/employees/{id}/manager',
            path: {
                'id': id,
            },
            errors: {
                403: `The user is not the owner`,
                404: `No such employee`,
            },
            signal,
        });
    }
}
