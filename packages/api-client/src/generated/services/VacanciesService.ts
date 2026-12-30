/* Written by generate-client.mjs: do not edit */
/* eslint-disable */
import { request as __request } from '../../core/request';
export class VacanciesService {
    /**
     * The vacancies the user had edits or letters made for
     * The last used first, without their texts. Only the user sees them, also in a company.
     * @param limit Most items to return
     * @param cursor `nextCursor` of the previous page; omit for the first page
     * @param q Only records with every word of it, in any case
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static vacanciesControllerPage(
        limit: number = 50,
        cursor?: string,
        q?: string,
        signal?: AbortSignal,
    ): Promise<{
        items: Array<{
            id: string;
            /**
             * May be empty
             */
            title: string;
            /**
             * May be empty
             */
            company: string;
            createdAt: string;
            /**
             * When edits or a letter were last made for it
             */
            usedAt: string;
            /**
             * Profiles the edits were saved into, the last one first
             */
            profiles: Array<{
                id: string;
                title: string;
                project: string;
            }>;
            /**
             * Edits that wait for a decision, as long as they are kept
             */
            tailorings: Array<{
                profileId: string;
                /**
                 * The title of the profile
                 */
                profileTitle: string;
            }>;
            /**
             * Letters for it, as long as they are kept
             */
            letters: Array<{
                profileId: string;
                /**
                 * The title of the profile
                 */
                profileTitle: string;
                /**
                 * The id of the letter
                 */
                id: string;
            }>;
            /**
             * There are more of them than are named here
             */
            more: boolean;
        }>;
        /**
         * Cursor of the next page; null on the last page
         */
        nextCursor: string | null;
    }> {
        return __request({
            method: 'GET',
            url: '/api/vacancies',
            query: {
                'limit': limit,
                'cursor': cursor,
                'q': q,
            },
            signal,
        });
    }
    /**
     * A vacancy with its text
     * @param id
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static vacanciesControllerOne(
        id: string,
        signal?: AbortSignal,
    ): Promise<{
        id: string;
        /**
         * May be empty
         */
        title: string;
        /**
         * May be empty
         */
        company: string;
        createdAt: string;
        /**
         * When edits or a letter were last made for it
         */
        usedAt: string;
        /**
         * Profiles the edits were saved into, the last one first
         */
        profiles: Array<{
            id: string;
            title: string;
            project: string;
        }>;
        /**
         * Edits that wait for a decision, as long as they are kept
         */
        tailorings: Array<{
            profileId: string;
            /**
             * The title of the profile
             */
            profileTitle: string;
        }>;
        /**
         * Letters for it, as long as they are kept
         */
        letters: Array<{
            profileId: string;
            /**
             * The title of the profile
             */
            profileTitle: string;
            /**
             * The id of the letter
             */
            id: string;
        }>;
        /**
         * There are more of them than are named here
         */
        more: boolean;
        text: string;
    }> {
        return __request({
            method: 'GET',
            url: '/api/vacancies/{id}',
            path: {
                'id': id,
            },
            errors: {
                404: `No vacancy with this id`,
            },
            signal,
        });
    }
    /**
     * Delete a vacancy; profiles and letters made for it stay
     * @param id
     * @param signal Stops the request
     * @returns void
     * @throws ApiError
     */
    public static vacanciesControllerRemove(
        id: string,
        signal?: AbortSignal,
    ): Promise<void> {
        return __request({
            method: 'DELETE',
            url: '/api/vacancies/{id}',
            path: {
                'id': id,
            },
            errors: {
                404: `No vacancy with this id`,
            },
            signal,
        });
    }
    /**
     * Remember that its edits were saved into a profile
     * @param id
     * @param profileId
     * @param signal Stops the request
     * @returns void
     * @throws ApiError
     */
    public static vacanciesControllerAddProfile(
        id: string,
        profileId: string,
        signal?: AbortSignal,
    ): Promise<void> {
        return __request({
            method: 'PUT',
            url: '/api/vacancies/{id}/profiles/{profileId}',
            path: {
                'id': id,
                'profileId': profileId,
            },
            errors: {
                404: `No vacancy or no profile with this id`,
            },
            signal,
        });
    }
}
