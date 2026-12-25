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
