/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class CompanyService {
    /**
     * The company of the user, if any
     * @returns any
     * @throws ApiError
     */
    public static companiesControllerStatus(): CancelablePromise<{
        /**
         * Whether the account has a company or may make one
         */
        enabled: boolean;
        /**
         * The company of the user; absent for an individual
         */
        company?: {
            id: string;
            name: string;
            /**
             * Absent when the user may not manage the company, and reads only what it shares with them
             */
            role?: 'OWNER' | 'MANAGER';
        };
    }> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/company',
        });
    }
    /**
     * Turn the account into one of a new company
     * The user becomes its owner, and all their profiles belong to it. It cannot be undone.
     * @param requestBody
     * @returns any
     * @throws ApiError
     */
    public static companiesControllerCreate(
        requestBody: {
            name: string;
            /**
             * The user was told that the account and all its profiles will belong to the company, for good
             */
            accepted: boolean;
        },
    ): CancelablePromise<{
        id: string;
        name: string;
        /**
         * Absent when the user may not manage the company, and reads only what it shares with them
         */
        role?: 'OWNER' | 'MANAGER';
    }> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/company',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                404: `Companies are off, or not open to this account`,
                409: `The account has a company`,
            },
        });
    }
    /**
     * Rename the company
     * @param requestBody
     * @returns void
     * @throws ApiError
     */
    public static companiesControllerRename(
        requestBody: {
            name: string;
        },
    ): CancelablePromise<void> {
        return __request(OpenAPI, {
            method: 'PATCH',
            url: '/api/company',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                403: `The user is not its owner`,
                404: `Companies are off`,
            },
        });
    }
}
