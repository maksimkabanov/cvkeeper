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
     * @param code
     * @returns any
     * @throws ApiError
     */
    public static sharedResumesControllerPage(
        code: string,
    ): CancelablePromise<{
        /**
         * The HTML document. Show it only in a sandboxed iframe without `allow-same-origin`
         */
        html: string;
    }> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/shared-resumes/{code}',
            path: {
                'code': code,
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
