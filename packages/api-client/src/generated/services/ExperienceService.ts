/* Written by generate-client.mjs: do not edit */
/* eslint-disable */
import { request as __request } from '../../core/request';
export class ExperienceService {
    /**
     * All the user has done, to pick resumes from
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static experienceControllerFind(
        signal?: AbortSignal,
    ): Promise<{
        content: {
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
        };
        /**
         * The version to send with a change; null until the first save
         */
        updatedAt: string | null;
    }> {
        return __request({
            method: 'GET',
            url: '/api/experience',
            signal,
        });
    }
    /**
     * Save it as a whole; resumes stay as they are
     * @param requestBody
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static experienceControllerSave(
        requestBody: {
            /**
             * Replaces the stored document as a whole
             */
            content: {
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
            };
            /**
             * `updatedAt` of the version the change started from, left out for the first save. Another stored version gets 409 and stays as it is
             */
            updatedAt?: string;
        },
        signal?: AbortSignal,
    ): Promise<{
        content: {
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
        };
        /**
         * The version to send with a change; null until the first save
         */
        updatedAt: string | null;
    }> {
        return __request({
            method: 'PUT',
            url: '/api/experience',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                403: `An account of a company`,
                409: `Changed since it was loaded`,
            },
            signal,
        });
    }
}
