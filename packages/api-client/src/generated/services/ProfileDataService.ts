/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class ProfileDataService {
    /**
     * Create new profile data record
     * @param requestBody
     * @returns any Profile data successfully created
     * @throws ApiError
     */
    public static profileDataControllerCreate(
        requestBody: {
            /**
             * Title of the profile data
             */
            title: string;
            /**
             * JSON content of profile data
             */
            content: Record<string, any>;
        },
    ): CancelablePromise<{
        id: string;
        title: string;
        content: Record<string, any>;
        userId: string;
        createdAt: string;
        updatedAt: string;
    }> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/profile-data',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * Get all profile data records for authenticated user
     * @returns any List of profile data records
     * @throws ApiError
     */
    public static profileDataControllerFindAll(): CancelablePromise<Array<{
        id: string;
        title: string;
        content: Record<string, any>;
        userId: string;
        createdAt: string;
        updatedAt: string;
    }>> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/profile-data',
        });
    }
    /**
     * Get profile data record by ID
     * @param id
     * @returns any Profile data record found
     * @throws ApiError
     */
    public static profileDataControllerFindOne(
        id: string,
    ): CancelablePromise<{
        id: string;
        title: string;
        content: Record<string, any>;
        userId: string;
        createdAt: string;
        updatedAt: string;
    }> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/profile-data/{id}',
            path: {
                'id': id,
            },
            errors: {
                404: `Profile data not found`,
            },
        });
    }
    /**
     * Update profile data record by ID
     * @param id
     * @param requestBody
     * @returns any Profile data successfully updated
     * @throws ApiError
     */
    public static profileDataControllerUpdate(
        id: string,
        requestBody: {
            /**
             * Title of the profile data
             */
            title?: string;
            /**
             * JSON content of profile data
             */
            content?: Record<string, any>;
        },
    ): CancelablePromise<{
        id: string;
        title: string;
        content: Record<string, any>;
        userId: string;
        createdAt: string;
        updatedAt: string;
    }> {
        return __request(OpenAPI, {
            method: 'PATCH',
            url: '/api/profile-data/{id}',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                404: `Profile data not found`,
            },
        });
    }
    /**
     * Delete profile data record by ID
     * @param id
     * @returns any Profile data successfully deleted
     * @throws ApiError
     */
    public static profileDataControllerRemove(
        id: string,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'DELETE',
            url: '/api/profile-data/{id}',
            path: {
                'id': id,
            },
            errors: {
                404: `Profile data not found`,
            },
        });
    }
}
