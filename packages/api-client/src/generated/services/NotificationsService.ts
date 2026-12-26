/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class NotificationsService {
    /**
     * What the user of a company was told lately
     * @returns any
     * @throws ApiError
     */
    public static notificationsControllerList(): CancelablePromise<{
        /**
         * The latest 50, newest first
         */
        items: Array<{
            id: string;
            type: 'REVISION_PROPOSED' | 'REVISION_ACCEPTED' | 'REVISION_REJECTED' | 'PROFILE_SHARED' | 'PROFILE_CHANGED' | 'DRAFT_SENT' | 'DRAFT_ACCEPTED' | 'DRAFT_REJECTED';
            createdAt: string;
            read: boolean;
            /**
             * What it is about: a profile, or for `DRAFT_SENT` and `DRAFT_REJECTED` a draft of one
             */
            profile: {
                id: string;
                title: string;
                employeeName: string | null;
            };
        }>;
    }> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/notifications',
        });
    }
    /**
     * Mark notifications of the user as read
     * @param requestBody
     * @returns void
     * @throws ApiError
     */
    public static notificationsControllerMarkRead(
        requestBody: {
            ids: Array<string>;
        },
    ): CancelablePromise<void> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/notifications/read',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
}
