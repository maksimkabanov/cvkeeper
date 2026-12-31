/* Written by generate-client.mjs: do not edit */
/* eslint-disable */
import { request as __request } from '../../core/request';
export class ResumeUploadsService {
    /**
     * The uploaded resume files that wait for a decision
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static uploadsControllerList(
        signal?: AbortSignal,
    ): Promise<{
        /**
         * False when reading PDF and DOCX files is switched off; JSON files still go
         */
        readsPdf: boolean;
        /**
         * Largest PDF or DOCX file in bytes
         */
        maxPdfBytes: number;
        /**
         * Largest JSON file in bytes
         */
        maxJsonBytes: number;
        /**
         * How many files may wait here at a time
         */
        maxFiles: number;
        /**
         * PDF and DOCX files the company may read in a period
         */
        limit: number;
        /**
         * PDF and DOCX files the company may still read now
         */
        remaining: number;
        /**
         * The limit that would refuse a PDF or DOCX file now, if one would
         */
        refusal?: {
            statusCode: number;
            message: string;
            code: 'LIMIT_REACHED';
            metric: 'profiles' | 'links' | 'parses' | 'parseAttempts' | 'aiActions' | 'aiAttempts' | 'prints' | 'sharedPrints' | 'employees' | 'managers' | 'offers' | 'names';
            limit: number;
            /**
             * When a limit over time allows the next use
             */
            availableAt?: string;
            /**
             * To an employee: what is used up is of the company, not their own share
             */
            ofCompany?: boolean;
        };
        /**
         * About how long until all the files are read, until they are
         */
        secondsLeft?: number;
        /**
         * Of all managers of the company together, oldest first
         */
        items: Array<{
            id: string;
            status: 'QUEUED' | 'RUNNING' | 'DONE' | 'FAILED';
            /**
             * Name of the uploaded file
             */
            fileName: string;
            /**
             * Why the reading failed; FAILED when the file is not to blame
             */
            problem?: 'WRONG_FORMAT' | 'OLD_WORD' | 'UNREADABLE' | 'TOO_LONG' | 'NOT_A_RESUME' | 'FAILED';
            createdAt: string;
            /**
             * When what was read from the file is deleted
             */
            keptUntil?: string;
            /**
             * The name in the resume, once it is read; may be missing
             */
            name?: string;
            /**
             * The email in the resume
             */
            email?: string;
            /**
             * The job title in the resume
             */
            label?: string;
        }>;
    }> {
        return __request({
            method: 'GET',
            url: '/api/company/uploads',
            errors: {
                403: `The user manages no company`,
            },
            signal,
        });
    }
    /**
     * Upload one of the resume files, a PDF, DOCX or JSON Resume document
     * Many files are many requests, so none stops the others.
     * @param formData
     * @param signal Stops the request
     * @returns any Accepted: it is in the list now
     * @throws ApiError
     */
    public static uploadsControllerAdd(
        formData: {
            /**
             * One PDF or Word file (DOCX)
             */
            file: Blob;
        },
        signal?: AbortSignal,
    ): Promise<any> {
        return __request({
            method: 'POST',
            url: '/api/company/uploads',
            body: formData,
            mediaType: 'multipart/form-data',
            errors: {
                400: `Not one file in \`file\``,
                403: `The user manages no company, or a limit of it is reached`,
                409: `The files in the list take all the room (\`UPLOADS_FULL\`)`,
                413: `The file is too large`,
                422: `Neither a PDF nor a DOCX or JSON document`,
                503: `Switched off, no room, or the files of the day are read (\`SERVICE_LIMIT_REACHED\`)`,
            },
            signal,
        });
    }
    /**
     * What was read from a file
     * @param id
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static uploadsControllerDraft(
        id: string,
        signal?: AbortSignal,
    ): Promise<{
        /**
         * Name of the uploaded file
         */
        fileName: string;
        /**
         * What the file says. Values may break the rules of a profile (a text too long, a wrong link): repair them before saving, as with any imported document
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
    }> {
        return __request({
            method: 'GET',
            url: '/api/company/uploads/{id}',
            path: {
                'id': id,
            },
            errors: {
                404: `No file with this id is read`,
            },
            signal,
        });
    }
    /**
     * Leave a file out, with what was read from it
     * @param id
     * @param signal Stops the request
     * @returns void
     * @throws ApiError
     */
    public static uploadsControllerRemove(
        id: string,
        signal?: AbortSignal,
    ): Promise<void> {
        return __request({
            method: 'DELETE',
            url: '/api/company/uploads/{id}',
            path: {
                'id': id,
            },
            errors: {
                404: `No file with this id`,
                409: `It is being read (\`BEING_READ\`)`,
            },
            signal,
        });
    }
    /**
     * Make a profile of an employee from a file that is read
     * @param id
     * @param requestBody
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static uploadsControllerConfirm(
        id: string,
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
             * Whether the employee whose resume it is reads it in their account; INTERNAL when not given
             */
            visibility?: 'INTERNAL' | 'SHARED_WITH_EMPLOYEE';
            /**
             * The employee whose resume it is
             */
            employeeId?: string;
            /**
             * An employee to add together with the profile
             */
            newEmployee?: {
                fullName: string;
                /**
                 * The work email; null for none
                 */
                email?: string | null;
            };
            /**
             * A profile of `employeeId` that gets the document instead of a new one. Its title and visibility stay
             */
            replaces?: {
                /**
                 * A profile of the employee
                 */
                id: string;
                updatedAt: string;
            };
        },
        signal?: AbortSignal,
    ): Promise<{
        profileId: string;
        employeeId: string;
    }> {
        return __request({
            method: 'POST',
            url: '/api/company/uploads/{id}/profile',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                403: `A limit of the company is reached`,
                404: `No file with this id is read, or somebody has decided on it`,
                409: `The profile to replace has changed (\`VERSION_CHANGED\`)`,
            },
            signal,
        });
    }
}
