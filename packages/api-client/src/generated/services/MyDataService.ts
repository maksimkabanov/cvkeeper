/* Written by generate-client.mjs: do not edit */
/* eslint-disable */
import { request as __request } from '../../core/request';
export class MyDataService {
    /**
     * A page of the profiles the user sees, whole
     * @param cursor `nextCursor` of the previous page; omit for the first page
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static myDataControllerProfiles(
        cursor?: string,
        signal?: AbortSignal,
    ): Promise<{
        /**
         * Pass as `cursor` for the next page; null on the last one
         */
        nextCursor: string | null;
        items: Array<{
            title: string;
            project: string;
            createdAt: string;
            updatedAt: string;
            content: {
                /**
                 * Link to the version of the schema that can validate the resume
                 */
                $schema?: string;
                basics?: {
                    name?: string;
                    /**
                     * e.g. Web Developer
                     */
                    label?: string;
                    /**
                     * Photo: the address of one uploaded to /api/photos, an http(s) URL of a JPEG or PNG image, or the image itself as a base64 data URL
                     */
                    image?: string;
                    email?: string;
                    phone?: string;
                    /**
                     * Personal website or blog
                     */
                    url?: string;
                    summary?: string;
                    location?: {
                        /**
                         * Street address, may span several lines
                         */
                        address?: string;
                        postalCode?: string;
                        city?: string;
                        /**
                         * ISO 3166-1 alpha-2 code, e.g. US, ES
                         */
                        countryCode?: string;
                        /**
                         * State, province or region
                         */
                        region?: string;
                    };
                    profiles?: Array<{
                        /**
                         * e.g. Twitter, GitHub
                         */
                        network?: string;
                        username?: string;
                        url?: string;
                    }>;
                };
                work?: Array<{
                    /**
                     * cvkeeper extension: id of this entry, unique in the document; projects refer to it by workId
                     */
                    id?: string;
                    /**
                     * Company name
                     */
                    name?: string;
                    location?: string;
                    description?: string;
                    position?: string;
                    url?: string;
                    startDate?: string;
                    endDate?: string;
                    summary?: string;
                    highlights?: Array<string>;
                    /**
                     * cvkeeper extension: technologies used at this place of work, e.g. React, TypeScript
                     */
                    keywords?: Array<string>;
                }>;
                volunteer?: Array<{
                    organization?: string;
                    position?: string;
                    url?: string;
                    startDate?: string;
                    endDate?: string;
                    summary?: string;
                    highlights?: Array<string>;
                }>;
                education?: Array<{
                    institution?: string;
                    url?: string;
                    /**
                     * e.g. Arts, Computer Science
                     */
                    area?: string;
                    /**
                     * e.g. Bachelor
                     */
                    studyType?: string;
                    startDate?: string;
                    endDate?: string;
                    /**
                     * Grade point average, e.g. 3.67/4.0
                     */
                    score?: string;
                    courses?: Array<string>;
                }>;
                awards?: Array<{
                    title?: string;
                    date?: string;
                    awarder?: string;
                    summary?: string;
                }>;
                certificates?: Array<{
                    name?: string;
                    date?: string;
                    url?: string;
                    issuer?: string;
                }>;
                publications?: Array<{
                    name?: string;
                    publisher?: string;
                    releaseDate?: string;
                    url?: string;
                    summary?: string;
                }>;
                skills?: Array<{
                    /**
                     * e.g. Web Development
                     */
                    name?: string;
                    /**
                     * e.g. Master
                     */
                    level?: string;
                    keywords?: Array<string>;
                }>;
                languages?: Array<{
                    /**
                     * e.g. English, Spanish
                     */
                    language?: string;
                    /**
                     * e.g. Fluent, Beginner
                     */
                    fluency?: string;
                }>;
                interests?: Array<{
                    name?: string;
                    keywords?: Array<string>;
                }>;
                references?: Array<{
                    name?: string;
                    reference?: string;
                }>;
                projects?: Array<{
                    name?: string;
                    description?: string;
                    highlights?: Array<string>;
                    keywords?: Array<string>;
                    startDate?: string;
                    endDate?: string;
                    url?: string;
                    roles?: Array<string>;
                    /**
                     * Relevant company or entity affiliation
                     */
                    entity?: string;
                    /**
                     * e.g. volunteering, presentation, talk, application
                     */
                    type?: string;
                    /**
                     * cvkeeper extension: id of the work entry this project was done at
                     */
                    workId?: string;
                }>;
                meta?: {
                    /**
                     * URL (as per RFC 3986) to latest version of this document
                     */
                    canonical?: string;
                    /**
                     * A version field which follows semver, e.g. v1.0.0
                     */
                    version?: string;
                    /**
                     * Last modification time, ISO 8601
                     */
                    lastModified?: string;
                };
            };
        }>;
    }> {
        return __request({
            method: 'GET',
            url: '/api/my-data/profiles',
            query: {
                'cursor': cursor,
            },
            signal,
        });
    }
    /**
     * A page of the new profiles offered to the company, whole
     * Those the user sees in `/api/profile-drafts`.
     * @param cursor `nextCursor` of the previous page; omit for the first page
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static myDataControllerOfferedProfiles(
        cursor?: string,
        signal?: AbortSignal,
    ): Promise<{
        /**
         * Pass as `cursor` for the next page; null on the last one
         */
        nextCursor: string | null;
        items: Array<{
            title: string;
            project: string;
            /**
             * Why the company refused it; may be empty
             */
            comment: string;
            updatedAt: string;
            content: {
                /**
                 * Link to the version of the schema that can validate the resume
                 */
                $schema?: string;
                basics?: {
                    name?: string;
                    /**
                     * e.g. Web Developer
                     */
                    label?: string;
                    /**
                     * Photo: the address of one uploaded to /api/photos, an http(s) URL of a JPEG or PNG image, or the image itself as a base64 data URL
                     */
                    image?: string;
                    email?: string;
                    phone?: string;
                    /**
                     * Personal website or blog
                     */
                    url?: string;
                    summary?: string;
                    location?: {
                        /**
                         * Street address, may span several lines
                         */
                        address?: string;
                        postalCode?: string;
                        city?: string;
                        /**
                         * ISO 3166-1 alpha-2 code, e.g. US, ES
                         */
                        countryCode?: string;
                        /**
                         * State, province or region
                         */
                        region?: string;
                    };
                    profiles?: Array<{
                        /**
                         * e.g. Twitter, GitHub
                         */
                        network?: string;
                        username?: string;
                        url?: string;
                    }>;
                };
                work?: Array<{
                    /**
                     * cvkeeper extension: id of this entry, unique in the document; projects refer to it by workId
                     */
                    id?: string;
                    /**
                     * Company name
                     */
                    name?: string;
                    location?: string;
                    description?: string;
                    position?: string;
                    url?: string;
                    startDate?: string;
                    endDate?: string;
                    summary?: string;
                    highlights?: Array<string>;
                    /**
                     * cvkeeper extension: technologies used at this place of work, e.g. React, TypeScript
                     */
                    keywords?: Array<string>;
                }>;
                volunteer?: Array<{
                    organization?: string;
                    position?: string;
                    url?: string;
                    startDate?: string;
                    endDate?: string;
                    summary?: string;
                    highlights?: Array<string>;
                }>;
                education?: Array<{
                    institution?: string;
                    url?: string;
                    /**
                     * e.g. Arts, Computer Science
                     */
                    area?: string;
                    /**
                     * e.g. Bachelor
                     */
                    studyType?: string;
                    startDate?: string;
                    endDate?: string;
                    /**
                     * Grade point average, e.g. 3.67/4.0
                     */
                    score?: string;
                    courses?: Array<string>;
                }>;
                awards?: Array<{
                    title?: string;
                    date?: string;
                    awarder?: string;
                    summary?: string;
                }>;
                certificates?: Array<{
                    name?: string;
                    date?: string;
                    url?: string;
                    issuer?: string;
                }>;
                publications?: Array<{
                    name?: string;
                    publisher?: string;
                    releaseDate?: string;
                    url?: string;
                    summary?: string;
                }>;
                skills?: Array<{
                    /**
                     * e.g. Web Development
                     */
                    name?: string;
                    /**
                     * e.g. Master
                     */
                    level?: string;
                    keywords?: Array<string>;
                }>;
                languages?: Array<{
                    /**
                     * e.g. English, Spanish
                     */
                    language?: string;
                    /**
                     * e.g. Fluent, Beginner
                     */
                    fluency?: string;
                }>;
                interests?: Array<{
                    name?: string;
                    keywords?: Array<string>;
                }>;
                references?: Array<{
                    name?: string;
                    reference?: string;
                }>;
                projects?: Array<{
                    name?: string;
                    description?: string;
                    highlights?: Array<string>;
                    keywords?: Array<string>;
                    startDate?: string;
                    endDate?: string;
                    url?: string;
                    roles?: Array<string>;
                    /**
                     * Relevant company or entity affiliation
                     */
                    entity?: string;
                    /**
                     * e.g. volunteering, presentation, talk, application
                     */
                    type?: string;
                    /**
                     * cvkeeper extension: id of the work entry this project was done at
                     */
                    workId?: string;
                }>;
                meta?: {
                    /**
                     * URL (as per RFC 3986) to latest version of this document
                     */
                    canonical?: string;
                    /**
                     * A version field which follows semver, e.g. v1.0.0
                     */
                    version?: string;
                    /**
                     * Last modification time, ISO 8601
                     */
                    lastModified?: string;
                };
            };
        }>;
    }> {
        return __request({
            method: 'GET',
            url: '/api/my-data/offered-profiles',
            query: {
                'cursor': cursor,
            },
            signal,
        });
    }
    /**
     * A page of the vacancies of the user, with texts
     * @param cursor `nextCursor` of the previous page; omit for the first page
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static myDataControllerVacancies(
        cursor?: string,
        signal?: AbortSignal,
    ): Promise<{
        /**
         * Pass as `cursor` for the next page; null on the last one
         */
        nextCursor: string | null;
        items: Array<{
            title: string;
            company: string;
            text: string;
            createdAt: string;
        }>;
    }> {
        return __request({
            method: 'GET',
            url: '/api/my-data/vacancies',
            query: {
                'cursor': cursor,
            },
            signal,
        });
    }
}
