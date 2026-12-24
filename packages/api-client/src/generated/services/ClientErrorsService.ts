/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class ClientErrorsService {
    /**
     * Report an unexpected error of a browser app
     * Sent on only when error reports are on. The message is passed on only when it is known to hold no data of a user.
     * @param requestBody
     * @returns void
     * @throws ApiError
     */
    public static clientErrorsControllerReport(
        requestBody: {
            app: 'workplace';
            type: string;
            message: string;
            /**
             * Innermost call last
             */
            frames: Array<{
                filename: string;
                function: string;
                lineno: number;
                colno: number;
            }>;
            operation: 'render' | 'error' | 'unhandled-rejection' | 'print' | 'csp';
            route?: string;
            version?: string;
        },
    ): CancelablePromise<void> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/client-errors',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `Invalid report`,
            },
        });
    }
}
