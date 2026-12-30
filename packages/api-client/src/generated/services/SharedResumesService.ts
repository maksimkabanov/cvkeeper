/* Written by generate-client.mjs: do not edit */
/* eslint-disable */
import { request as __request } from '../../core/request';
export class SharedResumesService {
    /**
     * The page of a resume shared by a link
     * Answers within 15 seconds, with the page or with the time left.
     * @param code
     * @param ticket A random id the browser tab makes up and sends with every request for the page, also after a reload: it holds the place of the reader
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static sharedResumesControllerPage(
        code: string,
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
            signal,
        });
    }
    /**
     * What the preview of the link says of the resume
     * For messengers and social networks, so only of a resume open to anyone, whoever asks.
     * @param code
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static sharedResumesControllerPreview(
        code: string,
        signal?: AbortSignal,
    ): Promise<{
        /**
         * Name of the person; may be empty
         */
        name: string;
        /**
         * What they do; may be empty
         */
        label: string;
        /**
         * Start of the summary, else the skills; may be empty
         */
        about: string;
        /**
         * Address of the picture on this site; it changes with the resume
         */
        card: string;
    }> {
        return __request({
            method: 'GET',
            url: '/api/shared-resumes/{code}/preview',
            path: {
                'code': code,
            },
            errors: {
                401: `Open to signed-in users only`,
                404: `No such link, or it is closed`,
                429: `Too many requests from this IP`,
            },
            signal,
        });
    }
    /**
     * The picture of the preview of the link
     * @param code
     * @param signal Stops the request
     * @returns binary A JPEG of 1200x630
     * @throws ApiError
     */
    public static sharedResumesControllerCard(
        code: string,
        signal?: AbortSignal,
    ): Promise<Blob> {
        return __request({
            method: 'GET',
            url: '/api/shared-resumes/{code}/card.jpg',
            path: {
                'code': code,
            },
            errors: {
                401: `Open to signed-in users only`,
                404: `No such link, or it is closed`,
                429: `Too many requests from this IP`,
                503: `The picture cannot be made now`,
            },
            signal,
        });
    }
    /**
     * Have the PDF of a shared resume made
     * Answers within 5 seconds: the PDF can be downloaded, or the time left. A resume that did not change is printed once for all readers.
     * @param code
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static sharedResumesControllerPreparePdf(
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
            url: '/api/shared-resumes/{code}/pdf',
            path: {
                'code': code,
            },
            errors: {
                401: `Open to signed-in users only`,
                403: `Too many new PDFs of this resume today`,
                404: `No such link, or it is closed`,
                429: `Too many requests from this IP`,
                503: `The PDF cannot be made now`,
            },
            signal,
        });
    }
    /**
     * The PDF of a shared resume, once it is made
     * @param code
     * @param signal Stops the request
     * @returns binary The PDF, as an attachment named after the person
     * @throws ApiError
     */
    public static sharedResumesControllerPdf(
        code: string,
        signal?: AbortSignal,
    ): Promise<Blob> {
        return __request({
            method: 'GET',
            url: '/api/shared-resumes/{code}/pdf',
            path: {
                'code': code,
            },
            errors: {
                401: `Open to signed-in users only`,
                404: `No such link, or no PDF yet`,
                429: `Too many requests from this IP`,
            },
            signal,
        });
    }
}
