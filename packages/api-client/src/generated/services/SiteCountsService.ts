/* Written by generate-client.mjs: do not edit */
/* eslint-disable */
import { request as __request } from '../../core/request';
export class SiteCountsService {
    /**
     * Count a visit of the public site
     * @param requestBody
     * @param signal Stops the request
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
        signal?: AbortSignal,
    ): Promise<void> {
        return __request({
            method: 'POST',
            url: '/api/site-counts/visits',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `Unknown source`,
                429: `Too many requests from this IP`,
            },
            signal,
        });
    }
    /**
     * Count an opening of the sign-up form
     * @param signal Stops the request
     * @returns void
     * @throws ApiError
     */
    public static siteCountsControllerSignUpForm(
        signal?: AbortSignal,
    ): Promise<void> {
        return __request({
            method: 'POST',
            url: '/api/site-counts/sign-up-forms',
            errors: {
                429: `Too many requests from this IP`,
            },
            signal,
        });
    }
}
