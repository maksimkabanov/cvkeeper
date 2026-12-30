/* Written by generate-client.mjs: do not edit */
/* eslint-disable */
import { request as __request } from '../../core/request';
export class NotificationsService {
    /**
     * What the user of a company was told
     * @param limit Most items to return
     * @param cursor `nextCursor` of the previous page; omit for the first page
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static notificationsControllerList(
        limit: number = 50,
        cursor?: string,
        signal?: AbortSignal,
    ): Promise<{
        /**
         * Newest first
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
        /**
         * Pass as `cursor` for the next page; null on the last one
         */
        nextCursor: string | null;
        /**
         * New ones, on all pages together
         */
        unread: number;
    }> {
        return __request({
            method: 'GET',
            url: '/api/notifications',
            query: {
                'limit': limit,
                'cursor': cursor,
            },
            signal,
        });
    }
    /**
     * Mark notifications of the user as read
     * @param requestBody
     * @param signal Stops the request
     * @returns void
     * @throws ApiError
     */
    public static notificationsControllerMarkRead(
        requestBody: {
            ids: Array<string>;
        },
        signal?: AbortSignal,
    ): Promise<void> {
        return __request({
            method: 'POST',
            url: '/api/notifications/read',
            body: requestBody,
            mediaType: 'application/json',
            signal,
        });
    }
}
