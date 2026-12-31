/* Written by generate-client.mjs: do not edit */
/* eslint-disable */
import { request as __request } from '../../core/request';
export class ProfileDraftsService {
    /**
     * New profiles offered to the company
     * An employee gets their own, a manager those that wait for a decision and any they started before they managed the company.
     * @param limit Most items to return
     * @param cursor `nextCursor` of the previous page; omit for the first page
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static profileDraftsControllerList(
        limit: number = 50,
        cursor?: string,
        signal?: AbortSignal,
    ): Promise<{
        /**
         * Newest first: own ones, or for a manager those to decide on
         */
        items: Array<{
            id: string;
            title: string;
            project: string;
            status: 'DRAFT' | 'PENDING' | 'REJECTED';
            /**
             * Why the company refused it; may be empty
             */
            comment: string;
            updatedAt: string;
            /**
             * While a manager reviews it: the employee cannot change it, at most until then
             */
            reviewedUntil: string | null;
            employee: {
                id: string;
                fullName: string;
            };
        }>;
        /**
         * Pass as `cursor` for the next page; null on the last one
         */
        nextCursor: string | null;
        /**
         * How many there are on all pages
         */
        total: number;
        /**
         * How many an employee may have at a time
         */
        limit: number;
    }> {
        return __request({
            method: 'GET',
            url: '/api/profile-drafts',
            query: {
                'limit': limit,
                'cursor': cursor,
            },
            signal,
        });
    }
    /**
     * Start a profile to offer the company
     * Nobody else sees it until it is sent.
     * @param requestBody
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static profileDraftsControllerCreate(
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
            /**
             * The profile shared with the user it is a copy of, to show managers what is different
             */
            basedOnId?: string;
        },
        signal?: AbortSignal,
    ): Promise<{
        id: string;
        title: string;
        project: string;
        status: 'DRAFT' | 'PENDING' | 'REJECTED';
        /**
         * Why the company refused it; may be empty
         */
        comment: string;
        updatedAt: string;
        /**
         * While a manager reviews it: the employee cannot change it, at most until then
         */
        reviewedUntil: string | null;
        employee: {
            id: string;
            fullName: string;
        };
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
        /**
         * The profile it started as a copy of, if it is still there
         */
        basedOnId: string | null;
    }> {
        return __request({
            method: 'POST',
            url: '/api/profile-drafts',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                403: `Not an employee, or a manager, who adds profiles at once`,
            },
            signal,
        });
    }
    /**
     * A draft with its document
     * @param id
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static profileDraftsControllerFind(
        id: string,
        signal?: AbortSignal,
    ): Promise<{
        id: string;
        title: string;
        project: string;
        status: 'DRAFT' | 'PENDING' | 'REJECTED';
        /**
         * Why the company refused it; may be empty
         */
        comment: string;
        updatedAt: string;
        /**
         * While a manager reviews it: the employee cannot change it, at most until then
         */
        reviewedUntil: string | null;
        employee: {
            id: string;
            fullName: string;
        };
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
        /**
         * The profile it started as a copy of, if it is still there
         */
        basedOnId: string | null;
    }> {
        return __request({
            method: 'GET',
            url: '/api/profile-drafts/{id}',
            path: {
                'id': id,
            },
            errors: {
                404: `No such draft for the user`,
            },
            signal,
        });
    }
    /**
     * Change a draft of the user
     * One that is sent stays sent, with the new text.
     * @param id
     * @param requestBody
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static profileDraftsControllerUpdate(
        id: string,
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
            /**
             * `updatedAt` of the draft that was read. Changed since: 409
             */
            updatedAt: string;
        },
        signal?: AbortSignal,
    ): Promise<{
        id: string;
        title: string;
        project: string;
        status: 'DRAFT' | 'PENDING' | 'REJECTED';
        /**
         * Why the company refused it; may be empty
         */
        comment: string;
        updatedAt: string;
        /**
         * While a manager reviews it: the employee cannot change it, at most until then
         */
        reviewedUntil: string | null;
        employee: {
            id: string;
            fullName: string;
        };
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
        /**
         * The profile it started as a copy of, if it is still there
         */
        basedOnId: string | null;
    }> {
        return __request({
            method: 'PATCH',
            url: '/api/profile-drafts/{id}',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                403: `Not of a company`,
                404: `No such draft for the user`,
            },
            signal,
        });
    }
    /**
     * Delete a draft of the user, sent or not
     * @param id
     * @param signal Stops the request
     * @returns void
     * @throws ApiError
     */
    public static profileDraftsControllerRemove(
        id: string,
        signal?: AbortSignal,
    ): Promise<void> {
        return __request({
            method: 'DELETE',
            url: '/api/profile-drafts/{id}',
            path: {
                'id': id,
            },
            errors: {
                403: `Not of a company`,
                404: `No such draft for the user`,
            },
            signal,
        });
    }
    /**
     * Offer the draft to the company
     * One that is sent already stays as it is.
     * @param id
     * @param requestBody
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static profileDraftsControllerSend(
        id: string,
        requestBody: {
            /**
             * `updatedAt` of the draft that was read. Changed since: 409
             */
            updatedAt: string;
        },
        signal?: AbortSignal,
    ): Promise<{
        id: string;
        title: string;
        project: string;
        status: 'DRAFT' | 'PENDING' | 'REJECTED';
        /**
         * Why the company refused it; may be empty
         */
        comment: string;
        updatedAt: string;
        /**
         * While a manager reviews it: the employee cannot change it, at most until then
         */
        reviewedUntil: string | null;
        employee: {
            id: string;
            fullName: string;
        };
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
        /**
         * The profile it started as a copy of, if it is still there
         */
        basedOnId: string | null;
    }> {
        return __request({
            method: 'POST',
            url: '/api/profile-drafts/{id}/send',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                403: `Not of a company`,
                404: `No such draft for the user`,
            },
            signal,
        });
    }
    /**
     * Take back a draft nobody has decided on
     * @param id
     * @param requestBody
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static profileDraftsControllerWithdraw(
        id: string,
        requestBody: {
            /**
             * `updatedAt` of the draft that was read. Changed since: 409
             */
            updatedAt: string;
        },
        signal?: AbortSignal,
    ): Promise<{
        id: string;
        title: string;
        project: string;
        status: 'DRAFT' | 'PENDING' | 'REJECTED';
        /**
         * Why the company refused it; may be empty
         */
        comment: string;
        updatedAt: string;
        /**
         * While a manager reviews it: the employee cannot change it, at most until then
         */
        reviewedUntil: string | null;
        employee: {
            id: string;
            fullName: string;
        };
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
        /**
         * The profile it started as a copy of, if it is still there
         */
        basedOnId: string | null;
    }> {
        return __request({
            method: 'POST',
            url: '/api/profile-drafts/{id}/withdraw',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                403: `Not of a company`,
                404: `No such draft for the user`,
            },
            signal,
        });
    }
    /**
     * Keep a sent draft as it is while a manager reviews it
     * For a few minutes: ask again while it is on the screen.
     * @param id
     * @param requestBody
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static profileDraftsControllerStartReview(
        id: string,
        requestBody: {
            /**
             * `updatedAt` of the text on the screen. Changed since: 409
             */
            updatedAt: string;
        },
        signal?: AbortSignal,
    ): Promise<{
        /**
         * Until then the employee cannot change it. Ask again before, while it is read
         */
        reviewedUntil: string;
    }> {
        return __request({
            method: 'PUT',
            url: '/api/profile-drafts/{id}/review',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                403: `Only managers review`,
            },
            signal,
        });
    }
    /**
     * Let the employee change it again
     * @param id
     * @param signal Stops the request
     * @returns void
     * @throws ApiError
     */
    public static profileDraftsControllerStopReview(
        id: string,
        signal?: AbortSignal,
    ): Promise<void> {
        return __request({
            method: 'DELETE',
            url: '/api/profile-drafts/{id}/review',
            path: {
                'id': id,
            },
            signal,
        });
    }
    /**
     * Make a profile of a draft, or refuse it
     * @param id
     * @param requestBody
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static profileDraftsControllerDecide(
        id: string,
        requestBody: {
            /**
             * `updatedAt` of the draft that was read. Changed since: 409
             */
            updatedAt: string;
            /**
             * ACCEPTED makes it a profile of the company, which the employee sees and may propose changes of; REJECTED gives it back to the employee
             */
            decision: 'ACCEPTED' | 'REJECTED';
            /**
             * Of a refusal: why, for the employee
             */
            comment?: string;
        },
        signal?: AbortSignal,
    ): Promise<{
        /**
         * The profile made of an accepted one
         */
        profileId?: string;
    }> {
        return __request({
            method: 'POST',
            url: '/api/profile-drafts/{id}/decision',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                403: `Not a manager, or the company has no room for a profile`,
            },
            signal,
        });
    }
}
