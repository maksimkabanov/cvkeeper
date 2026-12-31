/* Written by generate-client.mjs: do not edit */
/* eslint-disable */
import { request as __request } from '../../core/request';
export class ResumeImportService {
    /**
     * Whether the user may read a file, and how the last one goes
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static resumeImportControllerStatus(
        signal?: AbortSignal,
    ): Promise<{
        /**
         * False when reading files is switched off
         */
        enabled: boolean;
        /**
         * Largest file in bytes
         */
        maxFileBytes: number;
        /**
         * Files the user may read in a period
         */
        limit: number;
        /**
         * Length of the period in days
         */
        days: number;
        /**
         * Files the user may still read now
         */
        remaining: number;
        /**
         * When the whole limit is available again, if any of it is used
         */
        renewsAt?: string;
        /**
         * When the next file may be read, if none may be now
         */
        availableAt?: string;
        /**
         * The limit that would refuse a file now, if one would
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
         * The last reading, until its draft or failure is dismissed
         */
        job?: {
            id: string;
            status: 'QUEUED' | 'RUNNING' | 'DONE' | 'FAILED';
            /**
             * Name of the uploaded file
             */
            fileName: string;
            /**
             * About how long until the file is read, until it is
             */
            secondsLeft?: number;
            /**
             * Why the reading failed; FAILED when the file is not to blame
             */
            problem?: 'WRONG_FORMAT' | 'OLD_WORD' | 'UNREADABLE' | 'TOO_LONG' | 'NOT_A_RESUME' | 'FAILED';
        };
    }> {
        return __request({
            method: 'GET',
            url: '/api/resume-import',
            signal,
        });
    }
    /**
     * Put a PDF or DOCX file into the queue of files to read
     * @param formData
     * @param signal Stops the request
     * @returns any Accepted: ask for the status until `job` is over
     * @throws ApiError
     */
    public static resumeImportControllerAdd(
        formData: {
            /**
             * One PDF or Word file (DOCX)
             */
            file: Blob;
        },
        signal?: AbortSignal,
    ): Promise<{
        /**
         * False when reading files is switched off
         */
        enabled: boolean;
        /**
         * Largest file in bytes
         */
        maxFileBytes: number;
        /**
         * Files the user may read in a period
         */
        limit: number;
        /**
         * Length of the period in days
         */
        days: number;
        /**
         * Files the user may still read now
         */
        remaining: number;
        /**
         * When the whole limit is available again, if any of it is used
         */
        renewsAt?: string;
        /**
         * When the next file may be read, if none may be now
         */
        availableAt?: string;
        /**
         * The limit that would refuse a file now, if one would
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
         * The last reading, until its draft or failure is dismissed
         */
        job?: {
            id: string;
            status: 'QUEUED' | 'RUNNING' | 'DONE' | 'FAILED';
            /**
             * Name of the uploaded file
             */
            fileName: string;
            /**
             * About how long until the file is read, until it is
             */
            secondsLeft?: number;
            /**
             * Why the reading failed; FAILED when the file is not to blame
             */
            problem?: 'WRONG_FORMAT' | 'OLD_WORD' | 'UNREADABLE' | 'TOO_LONG' | 'NOT_A_RESUME' | 'FAILED';
        };
    }> {
        return __request({
            method: 'POST',
            url: '/api/resume-import',
            body: formData,
            mediaType: 'multipart/form-data',
            errors: {
                400: `Not one file in \`file\``,
                403: `A limit of the account is reached`,
                409: `Another file of the user is being read, or its draft waits`,
                413: `The file is too large`,
                422: `The file is neither a PDF nor a DOCX document`,
                503: `Switched off, or the files of the day are read (\`SERVICE_LIMIT_REACHED\`)`,
            },
            signal,
        });
    }
    /**
     * The draft that was read from a file
     * @param id
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static resumeImportControllerResult(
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
            url: '/api/resume-import/{id}',
            path: {
                'id': id,
            },
            errors: {
                404: `No draft with this id`,
            },
            signal,
        });
    }
    /**
     * Forget a reading that is over, with its draft
     * @param id
     * @param signal Stops the request
     * @returns void
     * @throws ApiError
     */
    public static resumeImportControllerDismiss(
        id: string,
        signal?: AbortSignal,
    ): Promise<void> {
        return __request({
            method: 'DELETE',
            url: '/api/resume-import/{id}',
            path: {
                'id': id,
            },
            errors: {
                404: `No finished reading with this id`,
            },
            signal,
        });
    }
}
