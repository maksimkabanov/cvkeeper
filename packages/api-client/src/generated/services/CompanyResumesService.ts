/* Written by generate-client.mjs: do not edit */
/* eslint-disable */
import { request as __request } from '../../core/request';
export class CompanyResumesService {
    /**
     * The logo and the contacts of the company
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static anonymousResumesControllerBrand(
        signal?: AbortSignal,
    ): Promise<{
        /**
         * PNG or JPEG as a `data:` URL; without it the name is shown
         */
        logo?: string;
        /**
         * May be empty
         */
        website: string;
        /**
         * May be empty
         */
        email: string;
        /**
         * May be empty
         */
        phone: string;
        /**
         * Above the resumes that name the person too, not only above the anonymous; stays as it is when left out
         */
        onNamedResumes?: boolean;
    }> {
        return __request({
            method: 'GET',
            url: '/api/company/brand',
            errors: {
                403: `The user manages no company, where only managers are let in`,
                404: `Companies are off`,
            },
            signal,
        });
    }
    /**
     * Replace the logo and the contacts as a whole
     * @param requestBody
     * @param signal Stops the request
     * @returns void
     * @throws ApiError
     */
    public static anonymousResumesControllerSetBrand(
        requestBody: {
            /**
             * PNG or JPEG as a `data:` URL; without it the name is shown
             */
            logo?: string;
            /**
             * May be empty
             */
            website: string;
            /**
             * May be empty
             */
            email: string;
            /**
             * May be empty
             */
            phone: string;
            /**
             * Above the resumes that name the person too, not only above the anonymous; stays as it is when left out
             */
            onNamedResumes?: boolean;
        },
        signal?: AbortSignal,
    ): Promise<void> {
        return __request({
            method: 'PUT',
            url: '/api/company/brand',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                403: `The user manages no company, where only managers are let in`,
                404: `Companies are off`,
            },
            signal,
        });
    }
    /**
     * What stands above a resume that names the person
     * For everybody in the company, to preview and print; empty when nothing does.
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static anonymousResumesControllerNamedBrand(
        signal?: AbortSignal,
    ): Promise<{
        /**
         * Goes to the renderer as it is
         */
        brand?: {
            name: string;
            logo?: string;
            website?: string;
            email?: string;
            phone?: string;
        };
    }> {
        return __request({
            method: 'GET',
            url: '/api/company/named-resume-brand',
            errors: {
                403: `The user manages no company, where only managers are let in`,
                404: `Companies are off`,
            },
            signal,
        });
    }
    /**
     * Decide what anonymous resumes say instead of names of clients
     * For all resumes of the company, those behind links too.
     * @param requestBody
     * @param signal Stops the request
     * @returns void
     * @throws ApiError
     */
    public static anonymousResumesControllerSetClientNames(
        requestBody: {
            /**
             * Names to add or change; the others stay as they are
             */
            names: Array<{
                name: string;
                /**
                 * What readers see instead; empty while nobody has decided, and then the name is left out
                 */
                shownAs: string;
            }>;
        },
        signal?: AbortSignal,
    ): Promise<void> {
        return __request({
            method: 'PUT',
            url: '/api/company/client-names',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                403: `The user manages no company, where only managers are let in`,
                404: `Companies are off`,
            },
            signal,
        });
    }
    /**
     * A resume without what names the person, to preview and print
     * Names inside texts are found only when written as in their own fields: the user must look at the result.
     * @param requestBody
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static anonymousResumesControllerAnonymize(
        requestBody: {
            /**
             * JSON Resume document, saved or not
             */
            data: Record<string, any>;
            /**
             * Stands instead of the name; the initials when empty
             */
            alias?: string;
            language?: 'en' | 'es' | 'ru';
        },
        signal?: AbortSignal,
    ): Promise<{
        data: Record<string, any>;
        brand: {
            name: string;
            logo?: string;
            website?: string;
            email?: string;
            phone?: string;
        };
        /**
         * Names of clients and employers found in the resume
         */
        names: Array<{
            name: string;
            /**
             * What readers see instead; empty while nobody has decided, and then the name is left out
             */
            shownAs: string;
        }>;
    }> {
        return __request({
            method: 'POST',
            url: '/api/company/anonymous-resume',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                403: `The user manages no company, where only managers are let in`,
                404: `Companies are off`,
            },
            signal,
        });
    }
}
