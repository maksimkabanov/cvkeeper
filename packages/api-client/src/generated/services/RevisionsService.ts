/* Written by generate-client.mjs: do not edit */
/* eslint-disable */
import { request as __request } from '../../core/request';
export class RevisionsService {
    /**
     * What the employee proposes to change in a record
     * The employee gets their last revision, managers of the company only one that waits for a decision.
     * @param id
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static revisionsControllerFind(
        id: string,
        signal?: AbortSignal,
    ): Promise<{
        /**
         * Null when there is none for this user
         */
        revision: {
            status: 'PENDING' | 'ACCEPTED' | 'REJECTED';
            /**
             * The document of the employee; null once accepted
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
            } | null;
            /**
             * The document of the record the employee started from; null after the decision
             */
            base: {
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
            } | null;
            /**
             * `updatedAt` of that record: another one now means that the company has changed it since
             */
            baseUpdatedAt: string;
            updatedAt: string;
            decidedAt: string | null;
            /**
             * While a manager reviews it: the employee cannot change it, at most until then
             */
            reviewedUntil: string | null;
        } | null;
    }> {
        return __request({
            method: 'GET',
            url: '/api/profile-data/{id}/revision',
            path: {
                'id': id,
            },
            errors: {
                404: `Profile data not found`,
            },
            signal,
        });
    }
    /**
     * Propose changes of a record shared with the user
     * The record stays as it is until a manager accepts them.
     * @param id
     * @param requestBody
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static revisionsControllerPropose(
        id: string,
        requestBody: {
            /**
             * The whole JSON Resume document as the employee wants it. Replaces their revision that waits for a decision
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
             * `updatedAt` of what the edit started from: of the revision that waits for a decision, or of the record when none does. Changed since then: 409
             */
            updatedAt: string;
        },
        signal?: AbortSignal,
    ): Promise<{
        /**
         * Null when there is none for this user
         */
        revision: {
            status: 'PENDING' | 'ACCEPTED' | 'REJECTED';
            /**
             * The document of the employee; null once accepted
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
            } | null;
            /**
             * The document of the record the employee started from; null after the decision
             */
            base: {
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
            } | null;
            /**
             * `updatedAt` of that record: another one now means that the company has changed it since
             */
            baseUpdatedAt: string;
            updatedAt: string;
            decidedAt: string | null;
            /**
             * While a manager reviews it: the employee cannot change it, at most until then
             */
            reviewedUntil: string | null;
        } | null;
    }> {
        return __request({
            method: 'PUT',
            url: '/api/profile-data/{id}/revision',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                403: `The user may only read it`,
                404: `Profile data not found`,
                409: `Changed since it was loaded (\`VERSION_CHANGED\`), or nothing waits for a decision (\`NO_PENDING_REVISION\`)`,
            },
            signal,
        });
    }
    /**
     * Take back a revision that is not accepted
     * @param id
     * @param signal Stops the request
     * @returns void
     * @throws ApiError
     */
    public static revisionsControllerWithdraw(
        id: string,
        signal?: AbortSignal,
    ): Promise<void> {
        return __request({
            method: 'DELETE',
            url: '/api/profile-data/{id}/revision',
            path: {
                'id': id,
            },
            errors: {
                409: `Changed since it was loaded (\`VERSION_CHANGED\`), or nothing waits for a decision (\`NO_PENDING_REVISION\`)`,
            },
            signal,
        });
    }
    /**
     * Keep the revision as it is while a manager reviews it
     * For a few minutes: ask again while it is on the screen.
     * @param id
     * @param requestBody
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static revisionsControllerStartReview(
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
            url: '/api/profile-data/{id}/revision/review',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                403: `Only managers review`,
                404: `Profile data not found`,
                409: `Changed since it was loaded (\`VERSION_CHANGED\`), or nothing waits for a decision (\`NO_PENDING_REVISION\`)`,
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
    public static revisionsControllerStopReview(
        id: string,
        signal?: AbortSignal,
    ): Promise<void> {
        return __request({
            method: 'DELETE',
            url: '/api/profile-data/{id}/revision/review',
            path: {
                'id': id,
            },
            signal,
        });
    }
    /**
     * Accept the whole revision or keep the record as it is
     * @param id
     * @param requestBody
     * @param signal Stops the request
     * @returns void
     * @throws ApiError
     */
    public static revisionsControllerDecide(
        id: string,
        requestBody: {
            /**
             * ACCEPTED puts the whole document of the employee into the record, REJECTED leaves the record as it is
             */
            decision: 'ACCEPTED' | 'REJECTED';
            /**
             * `updatedAt` of the revision that was read
             */
            revisionUpdatedAt: string;
            /**
             * `updatedAt` of the record it was compared with. A refusal does not look at it
             */
            profileUpdatedAt: string;
        },
        signal?: AbortSignal,
    ): Promise<void> {
        return __request({
            method: 'POST',
            url: '/api/profile-data/{id}/revision/decision',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                403: `Only managers decide`,
                404: `Profile data not found`,
                409: `Changed since it was loaded (\`VERSION_CHANGED\`), or nothing waits for a decision (\`NO_PENDING_REVISION\`)`,
            },
            signal,
        });
    }
}
