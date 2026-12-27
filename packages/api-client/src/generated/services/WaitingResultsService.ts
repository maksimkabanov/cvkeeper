/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class WaitingResultsService {
    /**
     * What is being done for the user, or is done and waits for them
     * @returns any
     * @throws ApiError
     */
    public static waitingResultsControllerFind(): CancelablePromise<{
        /**
         * The file of the user that is read, or waits to be saved
         */
        import?: {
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
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/waiting-results',
        });
    }
    /**
     * Tell no more about requests for edits or letters that are over
     * The results stay with their profiles. Unknown ids are ignored
     * @param requestBody
     * @returns void
     * @throws ApiError
     */
    public static waitingResultsControllerSee(
        requestBody: {
            ids: Array<string>;
        },
    ): CancelablePromise<void> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/waiting-results/seen',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
}
