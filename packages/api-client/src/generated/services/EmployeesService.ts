/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class EmployeesService {
    /**
     * The employees of the company, by name
     * @returns any
     * @throws ApiError
     */
    public static employeesControllerList(): CancelablePromise<{
        /**
         * All employees by name: a plan keeps their number small
         */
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
             * Whether the company made an account for them
             */
            hasAccount: boolean;
            /**
             * Whether they work on the profiles of the company
             */
            manages: boolean;
        }>;
        /**
         * How many employees the company may have
         */
        limit: number;
    }> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/company/employees',
            errors: {
                403: `The user manages no company`,
            },
        });
    }
    /**
     * Add an employee
     * @param requestBody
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
    ): CancelablePromise<{
        id: string;
        fullName: string;
        email: string | null;
        createdAt: string;
        /**
         * How many profiles the company has of them
         */
        profiles: number;
        /**
         * Whether the company made an account for them
         */
        hasAccount: boolean;
        /**
         * Whether they work on the profiles of the company
         */
        manages: boolean;
    }> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/company/employees',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                403: `The user manages no company, or it has as many employees as it may have`,
            },
        });
    }
    /**
     * How much employees may tailor, and have
     * @returns any
     * @throws ApiError
     */
    public static employeesControllerTailoring(): CancelablePromise<{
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
        /**
         * Who has used it in their running period, and how often
         */
        employees: Array<{
            /**
             * The employee
             */
            id: string;
            used: number;
        }>;
    }> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/company/employees/tailoring',
            errors: {
                403: `The user manages no company`,
            },
        });
    }
    /**
     * Let employees tailor their profiles, or no longer
     * The company pays with its AI actions. It works while the company has a paid plan.
     * @param requestBody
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
    ): CancelablePromise<{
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
        /**
         * Who has used it in their running period, and how often
         */
        employees: Array<{
            /**
             * The employee
             */
            id: string;
            used: number;
        }>;
    }> {
        return __request(OpenAPI, {
            method: 'PUT',
            url: '/api/company/employees/tailoring',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                403: `The user is not the owner`,
            },
        });
    }
    /**
     * Add the employees of a list, all or none
     * Who has the email of an employee already is left out. People without an email are always added, as names may repeat. Nobody is changed, deleted or invited.
     * @param requestBody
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
    ): CancelablePromise<{
        /**
         * How many were added: the others have an email already known
         */
        added: number;
    }> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/company/employees/batch',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                403: `The user manages no company, or they are more than it may have: nobody is added`,
            },
        });
    }
    /**
     * The profiles of the company that have no employee, newest first
     * @returns any
     * @throws ApiError
     */
    public static employeesControllerProfilesWithout(): CancelablePromise<Array<{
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
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/company/employees/missing',
            errors: {
                403: `The user manages no company`,
            },
        });
    }
    /**
     * Give profiles without an employee to new or known employees
     * All or none. A new one with the email of an employee is that employee. The employees do not see the profiles, and nobody is invited.
     * @param requestBody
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
    ): CancelablePromise<{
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
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/company/employees/from-profiles',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `A profile is named twice, or an employee is not there`,
                403: `The user manages no company, or the new ones are more than it may have`,
                404: `All of the profiles are gone or have an employee by now`,
            },
        });
    }
    /**
     * Change the name or the email of an employee
     * @param id
     * @param requestBody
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
    ): CancelablePromise<{
        id: string;
        fullName: string;
        email: string | null;
        createdAt: string;
        /**
         * How many profiles the company has of them
         */
        profiles: number;
        /**
         * Whether the company made an account for them
         */
        hasAccount: boolean;
        /**
         * Whether they work on the profiles of the company
         */
        manages: boolean;
    }> {
        return __request(OpenAPI, {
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
        });
    }
    /**
     * Delete an employee with all their profiles
     * It cannot be undone. Links to the profiles close.
     * @param id
     * @returns void
     * @throws ApiError
     */
    public static employeesControllerRemove(
        id: string,
    ): CancelablePromise<void> {
        return __request(OpenAPI, {
            method: 'DELETE',
            url: '/api/company/employees/{id}',
            path: {
                'id': id,
            },
            errors: {
                404: `No such employee`,
                409: `The employee has an account (\`EMPLOYEE_HAS_ACCOUNT\`): the owner deletes both together`,
            },
        });
    }
    /**
     * Let an employee work on the profiles of the company
     * Only the owner decides it. Safe to repeat.
     * @param id
     * @returns void
     * @throws ApiError
     */
    public static employeesControllerAddManager(
        id: string,
    ): CancelablePromise<void> {
        return __request(OpenAPI, {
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
        });
    }
    /**
     * Take that permission back
     * The account stays, and so do the profiles and links they made.
     * @param id
     * @returns void
     * @throws ApiError
     */
    public static employeesControllerRemoveManager(
        id: string,
    ): CancelablePromise<void> {
        return __request(OpenAPI, {
            method: 'DELETE',
            url: '/api/company/employees/{id}/manager',
            path: {
                'id': id,
            },
            errors: {
                403: `The user is not the owner`,
                404: `No such employee`,
            },
        });
    }
}
