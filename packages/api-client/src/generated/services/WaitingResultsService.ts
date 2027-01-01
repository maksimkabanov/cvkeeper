/* Written by generate-client.mjs: do not edit */
/* eslint-disable */
import { request as __request } from '../../core/request';
export class WaitingResultsService {
    /**
     * What is being done for the user, or is done and waits for them
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static waitingResultsControllerFind(
        signal?: AbortSignal,
    ): Promise<{
        /**
         * The file of the user that is read, or waits to be saved
         */
        import?: {
            id: string;
            status: 'QUEUED' | 'RUNNING' | 'DONE' | 'FAILED';
        };
        /**
         * What of the history suits a vacancy: the last request, unless the user has seen how it ended
         */
        pick?: {
            id: string;
            status: 'QUEUED' | 'RUNNING' | 'DONE' | 'FAILED';
        };
        /**
         * Requests for edits that go on, or whose end the user has not seen yet, newest first
         */
        tailorings: Array<{
            id: string;
            status: 'QUEUED' | 'RUNNING' | 'DONE' | 'FAILED';
            profile: {
                id: string;
                title: string;
                /**
                 * The name of the employee of a company it belongs to
                 */
                employee: string | null;
            };
        }>;
        /**
         * The same for cover letters; left out when there are none
         */
        letters?: Array<{
            id: string;
            status: 'QUEUED' | 'RUNNING' | 'DONE' | 'FAILED';
            profile: {
                id: string;
                title: string;
                /**
                 * The name of the employee of a company it belongs to
                 */
                employee: string | null;
            };
        }>;
        /**
         * The uploaded resume files of the company of a manager
         */
        uploads?: {
            /**
             * Files that are not read yet
             */
            reading: number;
            /**
             * Files that wait for a decision
             */
            ready: number;
            /**
             * Files that could not be read
             */
            failed: number;
        };
    }> {
        return __request({
            method: 'GET',
            url: '/api/waiting-results',
            signal,
        });
    }
    /**
     * Tell no more about requests for edits or letters that are over
     * The results stay with their profiles. Unknown ids are ignored
     * @param requestBody
     * @param signal Stops the request
     * @returns void
     * @throws ApiError
     */
    public static waitingResultsControllerSee(
        requestBody: {
            ids: Array<string>;
        },
        signal?: AbortSignal,
    ): Promise<void> {
        return __request({
            method: 'POST',
            url: '/api/waiting-results/seen',
            body: requestBody,
            mediaType: 'application/json',
            signal,
        });
    }
}
