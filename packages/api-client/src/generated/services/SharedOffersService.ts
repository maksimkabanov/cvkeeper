/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class SharedOffersService {
    /**
     * An offer with its people, without their resumes
     * Managers of the company get a draft too.
     * @param code
     * @returns any
     * @throws ApiError
     */
    public static sharedOffersControllerOffer(
        code: string,
    ): CancelablePromise<{
        /**
         * Not open yet: only managers of the company get it
         */
        draft: boolean;
        title: string;
        /**
         * Plain text; may be empty
         */
        intro: string;
        /**
         * May be empty
         */
        contactName: string;
        /**
         * May be empty
         */
        contactEmail: string;
        expiresAt: string;
        company: {
            name: string;
            /**
             * PNG or JPEG as a `data:` URL
             */
            logo?: string;
            website?: string;
        };
        people: Array<{
            id: string;
            /**
             * The name, or what stands instead of it; may be empty
             */
            name: string;
            /**
             * May be empty
             */
            role: string;
            /**
             * Plain text; may be empty
             */
            summary: string;
            /**
             * The first day they can work
             */
            availableFrom?: string;
            /**
             * How much of their time is free, in percent
             */
            allocation?: number;
            rate?: string;
        }>;
    }> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/shared-offers/{code}',
            path: {
                'code': code,
            },
            errors: {
                401: `Open to signed-in users only`,
                404: `No such offer, or it is over`,
                429: `Too many requests from this IP`,
            },
        });
    }
    /**
     * The page of a resume in an offer
     * Answers within 15 seconds, with the page or with the time left.
     * @param code
     * @param personId
     * @param ticket A random id the browser tab makes up and sends with every request for the page, also after a reload: it holds the place of the reader
     * @returns any
     * @throws ApiError
     */
    public static sharedOffersControllerPage(
        code: string,
        personId: string,
        ticket: string,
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
            url: '/api/shared-offers/{code}/people/{personId}',
            path: {
                'code': code,
                'personId': personId,
            },
            query: {
                'ticket': ticket,
            },
            errors: {
                401: `Open to signed-in users only`,
                404: `No such offer, or it is over`,
                429: `Too many requests from this IP`,
                503: `The page cannot be made now`,
            },
        });
    }
    /**
     * Have the PDF of a resume in an offer made
     * Answers within 5 seconds: the PDF can be downloaded, or the time left.
     * @param code
     * @param personId
     * @returns any
     * @throws ApiError
     */
    public static sharedOffersControllerPreparePdf(
        code: string,
        personId: string,
    ): CancelablePromise<{
        ready: boolean;
        /**
         * It is not made yet: about how many seconds are left. Ask again at once
         */
        waitSeconds?: number;
    }> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/shared-offers/{code}/people/{personId}/pdf',
            path: {
                'code': code,
                'personId': personId,
            },
            errors: {
                401: `Open to signed-in users only`,
                403: `Too many new PDFs of this company today`,
                404: `No such offer, or it is over`,
                429: `Too many requests from this IP`,
                503: `The PDF cannot be made now`,
            },
        });
    }
    /**
     * The PDF of a resume in an offer, once it is made
     * @param code
     * @param personId
     * @returns binary The PDF, as an attachment
     * @throws ApiError
     */
    public static sharedOffersControllerPdf(
        code: string,
        personId: string,
    ): CancelablePromise<Blob> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/shared-offers/{code}/people/{personId}/pdf',
            path: {
                'code': code,
                'personId': personId,
            },
            errors: {
                401: `Open to signed-in users only`,
                404: `No such offer, or no PDF yet`,
                429: `Too many requests from this IP`,
            },
        });
    }
    /**
     * Have the PDFs of all people of an offer made
     * Answers within 5 seconds: the archive can be downloaded, or the time left.
     * @param code
     * @returns any
     * @throws ApiError
     */
    public static sharedOffersControllerPrepareArchive(
        code: string,
    ): CancelablePromise<{
        ready: boolean;
        /**
         * It is not made yet: about how many seconds are left. Ask again at once
         */
        waitSeconds?: number;
    }> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/shared-offers/{code}/archive',
            path: {
                'code': code,
            },
            errors: {
                401: `Open to signed-in users only`,
                403: `Too many new PDFs of this company today`,
                404: `No such offer, or it is over`,
                429: `Too many requests from this IP`,
                503: `A PDF cannot be made now`,
            },
        });
    }
    /**
     * The PDFs of all people of an offer in one ZIP, once they are made
     * @param code
     * @returns binary The archive, as an attachment named after the offer
     * @throws ApiError
     */
    public static sharedOffersControllerArchive(
        code: string,
    ): CancelablePromise<Blob> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/shared-offers/{code}/archive',
            path: {
                'code': code,
            },
            errors: {
                401: `Open to signed-in users only`,
                404: `No such offer, or no PDFs yet`,
                429: `Too many requests from this IP`,
            },
        });
    }
}
