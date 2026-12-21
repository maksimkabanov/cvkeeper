/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class PrintsService {
    /**
     * How many PDFs the user may still get
     * @returns any
     * @throws ApiError
     */
    public static printsControllerAllowance(): CancelablePromise<{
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
         * When the next PDF may be printed, if none may be now
         */
        availableAt?: string;
    }> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/prints',
        });
    }
    /**
     * Print a resume to an A4 PDF, counted against the limit
     * Takes the body of `POST /api/render/preview`; the renderer checks it. A print that gives no PDF is not counted.
     * @param requestBody
     * @returns binary The PDF, as an attachment named after the person
     * @throws ApiError
     */
    public static printsControllerPrint(
        requestBody: Record<string, any>,
    ): CancelablePromise<Blob> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/prints',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `Refused by the renderer`,
                403: `The limit of the account is reached`,
                404: `No template with this id`,
                429: `Too many prints in a short time; \`Retry-After\` says in how many seconds to try again`,
                503: `Too many prints at once, or the print took too long`,
            },
        });
    }
}
