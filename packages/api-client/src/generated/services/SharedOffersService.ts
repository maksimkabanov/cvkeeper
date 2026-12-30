/* Written by generate-client.mjs: do not edit */
/* eslint-disable */
import { request as __request } from '../../core/request';
export class SharedOffersService {
    /**
     * An offer with its people, without their resumes
     * Managers of the company get a draft too.
     * @param code
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static sharedOffersControllerOffer(
        code: string,
        signal?: AbortSignal,
    ): Promise<{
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
        return __request({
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
            signal,
        });
    }
    /**
     * The page of a resume in an offer
     * Answers within 15 seconds, with the page or with the time left.
     * @param code
     * @param personId
     * @param ticket A random id the browser tab makes up and sends with every request for the page, also after a reload: it holds the place of the reader
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static sharedOffersControllerPage(
        code: string,
        personId: string,
        ticket: string,
        signal?: AbortSignal,
    ): Promise<{
        /**
         * The HTML document. Show it only in a sandboxed iframe without `allow-same-origin`
         */
        html?: string;
        /**
         * The page is not made yet: about how many seconds are left. Ask again at once with the same ticket; the place is lost 15 seconds later
         */
        waitSeconds?: number;
    }> {
        return __request({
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
            signal,
        });
    }
    /**
     * Have the PDF of a resume in an offer made
     * Answers within 5 seconds: the PDF can be downloaded, or the time left.
     * @param code
     * @param personId
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static sharedOffersControllerPreparePdf(
        code: string,
        personId: string,
        signal?: AbortSignal,
    ): Promise<{
        ready: boolean;
        /**
         * It is not made yet: about how many seconds are left. Ask again at once
         */
        waitSeconds?: number;
    }> {
        return __request({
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
            signal,
        });
    }
    /**
     * The PDF of a resume in an offer, once it is made
     * @param code
     * @param personId
     * @param signal Stops the request
     * @returns binary The PDF, as an attachment
     * @throws ApiError
     */
    public static sharedOffersControllerPdf(
        code: string,
        personId: string,
        signal?: AbortSignal,
    ): Promise<Blob> {
        return __request({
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
            signal,
        });
    }
    /**
     * Have the PDFs of all people of an offer made
     * Answers within 5 seconds: the archive can be downloaded, or the time left.
     * @param code
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static sharedOffersControllerPrepareArchive(
        code: string,
        signal?: AbortSignal,
    ): Promise<{
        ready: boolean;
        /**
         * It is not made yet: about how many seconds are left. Ask again at once
         */
        waitSeconds?: number;
    }> {
        return __request({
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
            signal,
        });
    }
    /**
     * The PDFs of all people of an offer in one ZIP, once they are made
     * @param code
     * @param signal Stops the request
     * @returns binary The archive, as an attachment named after the offer
     * @throws ApiError
     */
    public static sharedOffersControllerArchive(
        code: string,
        signal?: AbortSignal,
    ): Promise<Blob> {
        return __request({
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
            signal,
        });
    }
}
