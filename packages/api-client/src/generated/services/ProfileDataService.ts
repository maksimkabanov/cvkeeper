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
             * The vacancy or project the record is meant for; empty when there is none
             */
            project?: string;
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
        project: string;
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
                403: `The organization has as many records as it may have`,
                404: `The user is not a member of the organization`,
            },
        });
    }
    /**
     * List profile data records of the organization, newest first
     * Paged by cursor. Items are summaries without the document: GET /:id for the whole record.
     * @param orgId Organization that owns the records, from GET /api/orgs
     * @param limit Most items to return
     * @param cursor `nextCursor` of the previous page; omit for the first page
     * @param q Only records whose title or project contains this text, case ignored
     * @returns any A page of summaries
     * @throws ApiError
     */
    public static profileDataControllerFindPage(
        orgId: string,
        limit: number = 50,
        cursor?: string,
        q?: string,
    ): CancelablePromise<{
        items: Array<{
            id: string;
            title: string;
            /**
             * The vacancy or project it is meant for; empty when none
             */
            project: string;
            updatedAt: string;
            /**
             * basics.name
             */
            name: string | null;
            /**
             * basics.label
             */
            label: string | null;
            /**
             * Where to load basics.image from: its own http(s) URL, or for an uploaded photo the GET .../photo endpoint (versioned by updatedAt, so it can be cached)
             */
            imageUrl: string | null;
            sectionCounts: {
                skills: number;
                work: number;
                /**
                 * Projects linked to no work entry
                 */
                projects: number;
                education: number;
                languages: number;
                certificates: number;
                awards: number;
                volunteer: number;
                publications: number;
                interests: number;
                references: number;
            };
        }>;
        /**
         * Pass as `cursor` for the next page; null on the last page
         */
        nextCursor: string | null;
    }> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/orgs/{orgId}/profile-data',
            path: {
                'orgId': orgId,
            },
            query: {
                'limit': limit,
                'cursor': cursor,
                'q': q,
            },
            errors: {
                400: `Invalid limit, cursor or q`,
                404: `The user is not a member of the organization`,
            },
        });
    }
    /**
     * Get the uploaded photo (basics.image) of a profile data record
     * Lists link here with ?v=<updatedAt>, so a changed record gets a new URL and the answer can be cached.
     * @param id
     * @param orgId Organization that owns the records, from GET /api/orgs
     * @param v
     * @returns binary The photo
     * @throws ApiError
     */
    public static profileDataControllerFindPhoto(
        id: string,
        orgId: string,
        v?: string,
    ): CancelablePromise<Blob> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/orgs/{orgId}/profile-data/{id}/photo',
            path: {
                'id': id,
                'orgId': orgId,
            },
            query: {
                'v': v,
            },
            errors: {
                404: `Profile data not found, or it has no uploaded photo`,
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
        project: string;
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
             * The vacancy or project the record is meant for; empty when there is none
             */
            project?: string;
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
            /**
             * `updatedAt` of the record the change started from: a record changed since then gets 409 and stays as it is. Without it the change is stored over whatever is there.
             */
            updatedAt?: string;
        },
    ): CancelablePromise<{
        id: string;
        title: string;
        project: string;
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
                409: `The record was changed since the given \`updatedAt\``,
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
     * Find a text in all or chosen profile data of the organization
     * Shows what POST .../replace would change; stores nothing. Only text is searched, not links, emails, phones, dates or ids.
     * @param orgId Organization that owns the records, from GET /api/orgs
     * @param requestBody
     * @returns any The matches by record
     * @throws ApiError
     */
    public static profileDataControllerPreviewReplace(
        orgId: string,
        requestBody: {
            /**
             * Text to find, taken literally
             */
            find: string;
            /**
             * Text to put in its place; an empty one deletes the text
             */
            replacement: string;
            /**
             * Tell upper and lower case apart
             */
            matchCase?: boolean;
            /**
             * Skip matches inside a longer word
             */
            wholeWords?: boolean;
            /**
             * Records to search; omit to search all of the organization
             */
            profileIds?: Array<string>;
        },
    ): CancelablePromise<{
        /**
         * Records with matches, newest first
         */
        profiles: Array<{
            id: string;
            title: string;
            updatedAt: string;
            changes: Array<{
                path: string;
                /**
                 * Name of the list entry the value is in, e.g. the company
                 */
                entry: string | null;
                /**
                 * The current value, cut at the matches
                 */
                segments: Array<{
                    text: string;
                    /**
                     * Whether this piece is to be replaced
                     */
                    match: boolean;
                }>;
                /**
                 * Why the value is removed instead of changed: its list already holds the new one, or nothing is left of it
                 */
                removal: 'duplicate' | 'empty' | null;
                /**
                 * The new value breaks a limit of the document, e.g. it is too long, so it cannot be replaced
                 */
                invalid: boolean;
            }>;
        }>;
        /**
         * There are more matches than one preview shows
         */
        truncated: boolean;
    }> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/orgs/{orgId}/profile-data/replace/preview',
            path: {
                'orgId': orgId,
            },
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `Invalid find, replacement or profileIds`,
                404: `The user is not a member of the organization, or a record of profileIds is not in it`,
            },
        });
    }
    /**
     * Replace a text in the chosen values of profile data
     * Takes the same text and options as the preview and the values to change from its answer. Changes all of them or none.
     * @param orgId Organization that owns the records, from GET /api/orgs
     * @param requestBody
     * @returns any How much was changed
     * @throws ApiError
     */
    public static profileDataControllerReplace(
        orgId: string,
        requestBody: {
            /**
             * Text to find, taken literally
             */
            find: string;
            /**
             * Text to put in its place; an empty one deletes the text
             */
            replacement: string;
            /**
             * Tell upper and lower case apart
             */
            matchCase?: boolean;
            /**
             * Skip matches inside a longer word
             */
            wholeWords?: boolean;
            profiles: Array<{
                id: string;
                /**
                 * `updatedAt` from the preview: a record changed since then gets 409
                 */
                updatedAt: string;
                /**
                 * Paths from the preview of the values to change
                 */
                paths: Array<string>;
            }>;
        },
    ): CancelablePromise<{
        /**
         * Records changed
         */
        profiles: number;
        /**
         * Values changed
         */
        changes: number;
    }> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/orgs/{orgId}/profile-data/replace',
            path: {
                'orgId': orgId,
            },
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `A path has no match, or its new value would not be valid`,
                404: `The user is not a member of the organization`,
                409: `A record was changed or deleted since the preview`,
            },
        });
    }
    /**
     * Duplicate a profile data record
     * Creates a copy in the same organization, authored by the current user. Without a title it is "<title> (copy)"; the project of the source is not copied.
     * @param id
     * @param orgId Organization that owns the records, from GET /api/orgs
     * @param requestBody
     * @returns any The new copy
     * @throws ApiError
     */
    public static profileDataControllerDuplicate(
        id: string,
        orgId: string,
        requestBody?: {
            /**
             * Title of the profile data
             */
            title?: string;
            /**
             * The vacancy or project the record is meant for; empty when there is none
             */
            project?: string;
        },
    ): CancelablePromise<{
        id: string;
        title: string;
        project: string;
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
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                403: `The organization has as many records as it may have`,
                404: `Profile data not found`,
            },
        });
    }
}
