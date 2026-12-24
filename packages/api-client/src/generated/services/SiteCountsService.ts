/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class SiteCountsService {
    /**
     * Count a visit of the public site
     * @param requestBody
     * @returns void
     * @throws ApiError
     */
    public static siteCountsControllerVisit(
        requestBody: {
            /**
             * Where the visitor came from, one of a fixed list
             */
            source: 'direct' | 'linkedin' | 'google' | 'otherSearch' | 'ai' | 'facebook' | 'instagram' | 'x' | 'reddit' | 'telegram' | 'whatsapp' | 'youtube' | 'github' | 'other';
        },
    ): CancelablePromise<void> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/site-counts/visits',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `Unknown source`,
                429: `Too many requests from this IP`,
            },
        });
    }
    /**
     * Count an opening of the sign-up form
     * @returns void
     * @throws ApiError
     */
    public static siteCountsControllerSignUpForm(): CancelablePromise<void> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/site-counts/sign-up-forms',
            errors: {
                429: `Too many requests from this IP`,
            },
        });
    }
}
