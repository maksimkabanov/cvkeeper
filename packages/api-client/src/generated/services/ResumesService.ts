/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class ResumesService {
    /**
     * Create a resume
     * @param requestBody
     * @returns any
     * @throws ApiError
     */
    public static resumesControllerCreate(
        requestBody: {
            title: string;
            /**
             * Profile data of the same user the resume shows
             */
            profileDataId: string;
            /**
             * Id of a template from GET /api/render/templates
             */
            templateId: string;
            settings?: {
                tagStyle?: 'plain' | 'pill';
                accentColor?: string;
                showPhoto?: boolean;
                /**
                 * Show the level of each skill after its name
                 */
                showSkillLevel?: boolean;
                /**
                 * Show how long each job and separate project lasted after its dates
                 */
                showDuration?: boolean;
                /**
                 * Keep paragraphs, entries and headings together across pages; when off, the content runs on to the next page like plain text
                 */
                smartPageBreaks?: boolean;
                /**
                 * Font of the whole page
                 */
                font?: 'arial' | 'times' | 'roboto' | 'inter';
                /**
                 * Sections from top to bottom; those left out follow in the default order
                 */
                sectionOrder?: Array<'summary' | 'skills' | 'work' | 'projects' | 'education' | 'volunteer' | 'certificates' | 'awards' | 'publications' | 'interests' | 'references' | 'languages'>;
                /**
                 * Language of headings, dates and durations
                 */
                language?: 'en' | 'es' | 'fr' | 'pt' | 'ru';
            };
        },
    ): CancelablePromise<{
        id: string;
        title: string;
        profileDataId: string;
        templateId: string;
        createdById: string;
        createdAt: string;
        updatedAt: string;
        settings: {
            tagStyle?: 'plain' | 'pill';
            accentColor?: string;
            showPhoto?: boolean;
            /**
             * Show the level of each skill after its name
             */
            showSkillLevel?: boolean;
            /**
             * Show how long each job and separate project lasted after its dates
             */
            showDuration?: boolean;
            /**
             * Keep paragraphs, entries and headings together across pages; when off, the content runs on to the next page like plain text
             */
            smartPageBreaks?: boolean;
            /**
             * Font of the whole page
             */
            font?: 'arial' | 'times' | 'roboto' | 'inter';
            /**
             * Sections from top to bottom; those left out follow in the default order
             */
            sectionOrder?: Array<'summary' | 'skills' | 'work' | 'projects' | 'education' | 'volunteer' | 'certificates' | 'awards' | 'publications' | 'interests' | 'references' | 'languages'>;
            /**
             * Language of headings, dates and durations
             */
            language?: 'en' | 'es' | 'fr' | 'pt' | 'ru';
        };
    }> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/resumes',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `Invalid body, or profile data of another user`,
            },
        });
    }
    /**
     * List resumes of the user, newest first
     * Paged by cursor. Items are summaries: GET /:id for the whole resume.
     * @param limit Most items to return
     * @param cursor `nextCursor` of the previous page; omit for the first page
     * @returns any
     * @throws ApiError
     */
    public static resumesControllerFindPage(
        limit: number = 50,
        cursor?: string,
    ): CancelablePromise<{
        items: Array<{
            id: string;
            title: string;
            templateId: string;
            /**
             * settings.accentColor; null when the template default is used
             */
            accentColor: string | null;
            updatedAt: string;
            profileDataId: string;
            /**
             * Title of the profile data the resume shows
             */
            profileDataTitle: string;
        }>;
        /**
         * Pass as `cursor` for the next page; null on the last page
         */
        nextCursor: string | null;
    }> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/resumes',
            query: {
                'limit': limit,
                'cursor': cursor,
            },
            errors: {
                400: `Invalid limit or cursor`,
            },
        });
    }
    /**
     * Get a resume by ID
     * @param id
     * @returns any
     * @throws ApiError
     */
    public static resumesControllerFindOne(
        id: string,
    ): CancelablePromise<{
        id: string;
        title: string;
        profileDataId: string;
        templateId: string;
        createdById: string;
        createdAt: string;
        updatedAt: string;
        settings: {
            tagStyle?: 'plain' | 'pill';
            accentColor?: string;
            showPhoto?: boolean;
            /**
             * Show the level of each skill after its name
             */
            showSkillLevel?: boolean;
            /**
             * Show how long each job and separate project lasted after its dates
             */
            showDuration?: boolean;
            /**
             * Keep paragraphs, entries and headings together across pages; when off, the content runs on to the next page like plain text
             */
            smartPageBreaks?: boolean;
            /**
             * Font of the whole page
             */
            font?: 'arial' | 'times' | 'roboto' | 'inter';
            /**
             * Sections from top to bottom; those left out follow in the default order
             */
            sectionOrder?: Array<'summary' | 'skills' | 'work' | 'projects' | 'education' | 'volunteer' | 'certificates' | 'awards' | 'publications' | 'interests' | 'references' | 'languages'>;
            /**
             * Language of headings, dates and durations
             */
            language?: 'en' | 'es' | 'fr' | 'pt' | 'ru';
        };
    }> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/resumes/{id}',
            path: {
                'id': id,
            },
            errors: {
                404: `Resume not found`,
            },
        });
    }
    /**
     * Update a resume by ID
     * @param id
     * @param requestBody
     * @returns any
     * @throws ApiError
     */
    public static resumesControllerUpdate(
        id: string,
        requestBody: {
            title?: string;
            profileDataId?: string;
            templateId?: string;
            /**
             * Replaces the stored settings as a whole (no merge)
             */
            settings?: {
                tagStyle?: 'plain' | 'pill';
                accentColor?: string;
                showPhoto?: boolean;
                /**
                 * Show the level of each skill after its name
                 */
                showSkillLevel?: boolean;
                /**
                 * Show how long each job and separate project lasted after its dates
                 */
                showDuration?: boolean;
                /**
                 * Keep paragraphs, entries and headings together across pages; when off, the content runs on to the next page like plain text
                 */
                smartPageBreaks?: boolean;
                /**
                 * Font of the whole page
                 */
                font?: 'arial' | 'times' | 'roboto' | 'inter';
                /**
                 * Sections from top to bottom; those left out follow in the default order
                 */
                sectionOrder?: Array<'summary' | 'skills' | 'work' | 'projects' | 'education' | 'volunteer' | 'certificates' | 'awards' | 'publications' | 'interests' | 'references' | 'languages'>;
                /**
                 * Language of headings, dates and durations
                 */
                language?: 'en' | 'es' | 'fr' | 'pt' | 'ru';
            };
        },
    ): CancelablePromise<{
        id: string;
        title: string;
        profileDataId: string;
        templateId: string;
        createdById: string;
        createdAt: string;
        updatedAt: string;
        settings: {
            tagStyle?: 'plain' | 'pill';
            accentColor?: string;
            showPhoto?: boolean;
            /**
             * Show the level of each skill after its name
             */
            showSkillLevel?: boolean;
            /**
             * Show how long each job and separate project lasted after its dates
             */
            showDuration?: boolean;
            /**
             * Keep paragraphs, entries and headings together across pages; when off, the content runs on to the next page like plain text
             */
            smartPageBreaks?: boolean;
            /**
             * Font of the whole page
             */
            font?: 'arial' | 'times' | 'roboto' | 'inter';
            /**
             * Sections from top to bottom; those left out follow in the default order
             */
            sectionOrder?: Array<'summary' | 'skills' | 'work' | 'projects' | 'education' | 'volunteer' | 'certificates' | 'awards' | 'publications' | 'interests' | 'references' | 'languages'>;
            /**
             * Language of headings, dates and durations
             */
            language?: 'en' | 'es' | 'fr' | 'pt' | 'ru';
        };
    }> {
        return __request(OpenAPI, {
            method: 'PATCH',
            url: '/api/resumes/{id}',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                404: `Resume not found`,
            },
        });
    }
    /**
     * Delete a resume by ID
     * @param id
     * @returns any Resume deleted
     * @throws ApiError
     */
    public static resumesControllerRemove(
        id: string,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'DELETE',
            url: '/api/resumes/{id}',
            path: {
                'id': id,
            },
            errors: {
                404: `Resume not found`,
            },
        });
    }
    /**
     * Duplicate a resume
     * Creates a copy titled "<title> (copy)".
     * @param id
     * @returns any
     * @throws ApiError
     */
    public static resumesControllerDuplicate(
        id: string,
    ): CancelablePromise<{
        id: string;
        title: string;
        profileDataId: string;
        templateId: string;
        createdById: string;
        createdAt: string;
        updatedAt: string;
        settings: {
            tagStyle?: 'plain' | 'pill';
            accentColor?: string;
            showPhoto?: boolean;
            /**
             * Show the level of each skill after its name
             */
            showSkillLevel?: boolean;
            /**
             * Show how long each job and separate project lasted after its dates
             */
            showDuration?: boolean;
            /**
             * Keep paragraphs, entries and headings together across pages; when off, the content runs on to the next page like plain text
             */
            smartPageBreaks?: boolean;
            /**
             * Font of the whole page
             */
            font?: 'arial' | 'times' | 'roboto' | 'inter';
            /**
             * Sections from top to bottom; those left out follow in the default order
             */
            sectionOrder?: Array<'summary' | 'skills' | 'work' | 'projects' | 'education' | 'volunteer' | 'certificates' | 'awards' | 'publications' | 'interests' | 'references' | 'languages'>;
            /**
             * Language of headings, dates and durations
             */
            language?: 'en' | 'es' | 'fr' | 'pt' | 'ru';
        };
    }> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/resumes/{id}/duplicate',
            path: {
                'id': id,
            },
            errors: {
                404: `Resume not found`,
            },
        });
    }
}
