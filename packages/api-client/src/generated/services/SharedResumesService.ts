/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class SharedResumesService {
    /**
     * The page of a resume shared by a link
     * With a `ticket` it answers within 15 seconds, with the page or with the time left. Without one it waits for the page up to 40 seconds.
     * @param code
     * @param ticket A random id the browser tab makes up and sends with every request for the page, also after a reload: it holds the place of the reader
     * @returns any
     * @throws ApiError
     */
    public static sharedResumesControllerPage(
        code: string,
        ticket?: string,
    ): CancelablePromise<{
        /**
         * The HTML document. Show it only in a sandboxed iframe without `allow-same-origin`
         */
        html?: string;
        /**
         * The page is not made yet: about how many seconds are left. Ask again at once with the same ticket; the place is lost 15 seconds later
         */
        waitSeconds?: number;
    }> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/shared-resumes/{code}',
            path: {
                'code': code,
            },
            query: {
                'ticket': ticket,
            },
            errors: {
                401: `Open to signed-in users only`,
                404: `No such link, or it is closed`,
                429: `Too many requests from this IP`,
                503: `The page cannot be made now`,
            },
        });
    }
}
