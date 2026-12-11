/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class OrganizationsService {
    /**
     * List organizations of the authenticated user; creates the personal one on first call
     * @returns any
     * @throws ApiError
     */
    public static organizationsControllerFindMine(): CancelablePromise<Array<{
        id: string;
        name: string;
        type: 'PERSONAL' | 'COMPANY';
        /**
         * Role of the current user in the organization
         */
        role: 'OWNER' | 'ADMIN' | 'MEMBER';
    }>> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/orgs',
        });
    }
}
