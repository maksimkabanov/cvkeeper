/* Written by generate-client.mjs: do not edit */
/* eslint-disable */
import { request as __request } from '../../core/request';
export class ClientErrorsService {
    /**
     * Report an unexpected error of a browser app
     * Sent on only when error reports are on. The message is passed on only when it is known to hold no data of a user.
     * @param requestBody
     * @param signal Stops the request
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
        signal?: AbortSignal,
    ): Promise<void> {
        return __request({
            method: 'POST',
            url: '/api/client-errors',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `Invalid report`,
            },
            signal,
        });
    }
    /**
     * Report an unexpected error of a page of the site
     * Sent on only when error reports are on. The message is passed on only when it is known to hold no data of a user.
     * @param requestBody
     * @param signal Stops the request
     * @returns void
     * @throws ApiError
     */
    public static siteErrorsControllerReport(
        requestBody: {
            type: string;
            message: string;
            /**
             * Innermost call last
             */
            frames: Array<{
                function: string;
                lineno: number;
                colno: number;
                filename: string;
            }>;
            operation: 'error' | 'unhandled-rejection';
            route: string;
            version?: string;
        },
        signal?: AbortSignal,
    ): Promise<void> {
        return __request({
            method: 'POST',
            url: '/api/site-errors',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `Invalid report`,
                429: `Too many requests from this IP`,
            },
            signal,
        });
    }
}
