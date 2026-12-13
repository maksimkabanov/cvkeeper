/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class ProfileDataService {
    /**
     * Create new profile data record
     * @param orgId Organization that owns the records, from GET /api/orgs
     * @param requestBody
     * @returns any Profile data successfully created
     * @throws ApiError
     */
    public static profileDataControllerCreate(
        orgId: string,
        requestBody: {
            /**
             * Title of the profile data
             */
            title: string;
            /**
             * A JSON Resume document (https://jsonresume.org/schema). Fields outside the specification are rejected.
             */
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
                     * Photo: an http(s) URL of a JPEG or PNG image, or the image itself as a base64 data URL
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
        },
    ): CancelablePromise<{
        id: string;
        title: string;
        content: Record<string, any>;
        orgId: string;
        createdById: string;
        createdAt: string;
        updatedAt: string;
    }> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/orgs/{orgId}/profile-data',
            path: {
                'orgId': orgId,
            },
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                404: `The user is not a member of the organization`,
            },
        });
    }
    /**
     * Get all profile data records of the organization
     * @param orgId Organization that owns the records, from GET /api/orgs
     * @returns any List of profile data records
     * @throws ApiError
     */
    public static profileDataControllerFindAll(
        orgId: string,
    ): CancelablePromise<Array<{
        id: string;
        title: string;
        content: Record<string, any>;
        orgId: string;
        createdById: string;
        createdAt: string;
        updatedAt: string;
    }>> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/orgs/{orgId}/profile-data',
            path: {
                'orgId': orgId,
            },
            errors: {
                404: `The user is not a member of the organization`,
            },
        });
    }
    /**
     * Get profile data record by ID
     * @param id
     * @param orgId Organization that owns the records, from GET /api/orgs
     * @returns any Profile data record found
     * @throws ApiError
     */
    public static profileDataControllerFindOne(
        id: string,
        orgId: string,
    ): CancelablePromise<{
        id: string;
        title: string;
        content: Record<string, any>;
        orgId: string;
        createdById: string;
        createdAt: string;
        updatedAt: string;
    }> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/orgs/{orgId}/profile-data/{id}',
            path: {
                'id': id,
                'orgId': orgId,
            },
            errors: {
                404: `Profile data not found`,
            },
        });
    }
    /**
     * Update profile data record by ID
     * @param id
     * @param orgId Organization that owns the records, from GET /api/orgs
     * @param requestBody
     * @returns any Profile data successfully updated
     * @throws ApiError
     */
    public static profileDataControllerUpdate(
        id: string,
        orgId: string,
        requestBody: {
            /**
             * Title of the profile data
             */
            title?: string;
            /**
             * A JSON Resume document that replaces the stored one as a whole (no merge). Fields outside the specification are rejected.
             */
            content?: {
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
                     * Photo: an http(s) URL of a JPEG or PNG image, or the image itself as a base64 data URL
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
        },
    ): CancelablePromise<{
        id: string;
        title: string;
        content: Record<string, any>;
        orgId: string;
        createdById: string;
        createdAt: string;
        updatedAt: string;
    }> {
        return __request(OpenAPI, {
            method: 'PATCH',
            url: '/api/orgs/{orgId}/profile-data/{id}',
            path: {
                'id': id,
                'orgId': orgId,
            },
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                404: `Profile data not found`,
            },
        });
    }
    /**
     * Delete profile data record by ID
     * @param id
     * @param orgId Organization that owns the records, from GET /api/orgs
     * @returns any Profile data successfully deleted
     * @throws ApiError
     */
    public static profileDataControllerRemove(
        id: string,
        orgId: string,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'DELETE',
            url: '/api/orgs/{orgId}/profile-data/{id}',
            path: {
                'id': id,
                'orgId': orgId,
            },
            errors: {
                404: `Profile data not found`,
                409: `The profile data is used by resumes`,
            },
        });
    }
    /**
     * Duplicate a profile data record
     * Creates a copy in the same organization, titled "<title> (copy)", authored by the current user.
     * @param id
     * @param orgId Organization that owns the records, from GET /api/orgs
     * @returns any The new copy
     * @throws ApiError
     */
    public static profileDataControllerDuplicate(
        id: string,
        orgId: string,
    ): CancelablePromise<{
        id: string;
        title: string;
        content: Record<string, any>;
        orgId: string;
        createdById: string;
        createdAt: string;
        updatedAt: string;
    }> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/orgs/{orgId}/profile-data/{id}/duplicate',
            path: {
                'id': id,
                'orgId': orgId,
            },
            errors: {
                404: `Profile data not found`,
            },
        });
    }
}
