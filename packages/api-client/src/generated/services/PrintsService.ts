/* Written by generate-client.mjs: do not edit */
/* eslint-disable */
import { request as __request } from '../../core/request';
export class PrintsService {
    /**
     * How many PDFs the user may still get
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static printsControllerAllowance(
        signal?: AbortSignal,
    ): Promise<{
        /**
         * PDFs the user may get in a period
         */
        limit: number;
        /**
         * Length of the period in days
         */
        days: number;
        /**
         * PDFs the user may still get now
         */
        remaining: number;
        /**
         * When the whole limit is available again, if any of it is used
         */
        renewsAt?: string;
        /**
         * When the next PDF may be printed, if none may be now
         */
        availableAt?: string;
    }> {
        return __request({
            method: 'GET',
            url: '/api/prints',
            signal,
        });
    }
    /**
     * Whether the PDF of a resume is kept, so that it is free
     * Takes the body of `POST /api/prints/jobs`; counts nothing.
     * @param requestBody
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static printsControllerReady(
        requestBody: Record<string, any>,
        signal?: AbortSignal,
    ): Promise<{
        /**
         * The PDF is there or being made, so asking for it is free
         */
        ready: boolean;
    }> {
        return __request({
            method: 'POST',
            url: '/api/prints/ready',
            body: requestBody,
            mediaType: 'application/json',
            signal,
        });
    }
    /**
     * Put a print of a resume into the queue, counted by the limit
     * Takes the body of `POST /api/render/preview`; the renderer checks it when the print runs. A print that gives no PDF is not counted, nor is the same resume again while its PDF is kept: the answer is that print.
     * @param requestBody
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static printsControllerAdd(
        requestBody: Record<string, any>,
        signal?: AbortSignal,
    ): Promise<{
        id: string;
        status: 'QUEUED' | 'RUNNING' | 'DONE' | 'FAILED';
        /**
         * About how long until the PDF is there, until it is
         */
        secondsLeft?: number;
        /**
         * Why there is no PDF: REFUSED when the renderer does not take the request, so trying again does not help
         */
        problem?: 'REFUSED' | 'FAILED';
    }> {
        return __request({
            method: 'POST',
            url: '/api/prints/jobs',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                403: `The limit of the account is reached: of prints, or of different names when no saved resume has this one`,
                429: `Too many prints of the user wait or run`,
            },
            signal,
        });
    }
    /**
     * Wait for a print to end
     * Answers when the print is over, or after 25 seconds with its state: ask again then. A waiting print nobody asks for is given up after 15 seconds and not counted.
     * @param id
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static printsControllerWait(
        id: string,
        signal?: AbortSignal,
    ): Promise<{
        id: string;
        status: 'QUEUED' | 'RUNNING' | 'DONE' | 'FAILED';
        /**
         * About how long until the PDF is there, until it is
         */
        secondsLeft?: number;
        /**
         * Why there is no PDF: REFUSED when the renderer does not take the request, so trying again does not help
         */
        problem?: 'REFUSED' | 'FAILED';
    }> {
        return __request({
            method: 'GET',
            url: '/api/prints/jobs/{id}',
            path: {
                'id': id,
            },
            errors: {
                404: `No such print, or it is too old`,
            },
            signal,
        });
    }
    /**
     * The PDF of a print, kept for 7 days
     * @param id
     * @param signal Stops the request
     * @returns binary The PDF, as an attachment named after the person
     * @throws ApiError
     */
    public static printsControllerPdf(
        id: string,
        signal?: AbortSignal,
    ): Promise<Blob> {
        return __request({
            method: 'GET',
            url: '/api/prints/jobs/{id}/pdf',
            path: {
                'id': id,
            },
            errors: {
                404: `There is no PDF, or no longer`,
            },
            signal,
        });
    }
}
