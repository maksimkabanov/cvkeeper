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
     * @param orgId Organization that owns the resumes, from GET /api/orgs
     * @param requestBody
     * @returns any
     * @throws ApiError
     */
    public static resumesControllerCreate(
        orgId: string,
        requestBody: {
            title: string;
            /**
             * Profile data of the same organization the resume shows
             */
            profileDataId: string;
            /**
             * Id of a template from GET /api/render/templates
             */
            templateId: string;
            settings?: {
                /**
                 * Allow page breaks between lines of a paragraph
                 */
                splitText?: boolean;
                tagStyle?: 'plain' | 'pill';
                accentColor?: string;
                showPhoto?: boolean;
                /**
                 * Show the level of each skill after its name
                 */
                showSkillLevel?: boolean;
                /**
                 * Language of headings, dates and durations
                 */
                language?: 'en' | 'es' | 'ru';
            };
        },
    ): CancelablePromise<{
        id: string;
        title: string;
        profileDataId: string;
        templateId: string;
        orgId: string;
        createdById: string;
        createdAt: string;
        updatedAt: string;
        settings: {
            /**
             * Allow page breaks between lines of a paragraph
             */
            splitText?: boolean;
            tagStyle?: 'plain' | 'pill';
            accentColor?: string;
            showPhoto?: boolean;
            /**
             * Show the level of each skill after its name
             */
            showSkillLevel?: boolean;
            /**
             * Language of headings, dates and durations
             */
            language?: 'en' | 'es' | 'ru';
        };
    }> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/orgs/{orgId}/resumes',
            path: {
                'orgId': orgId,
            },
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `Invalid body, or profile data of another organization`,
                404: `The user is not a member of the organization`,
            },
        });
    }
    /**
     * List resumes of the organization, newest first
     * Paged by cursor. Items are summaries: GET /:id for the whole resume.
     * @param orgId Organization that owns the resumes, from GET /api/orgs
     * @param limit Most items to return
     * @param cursor `nextCursor` of the previous page; omit for the first page
     * @returns any
     * @throws ApiError
     */
    public static resumesControllerFindPage(
        orgId: string,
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
            url: '/api/orgs/{orgId}/resumes',
            path: {
                'orgId': orgId,
            },
            query: {
                'limit': limit,
                'cursor': cursor,
            },
            errors: {
                400: `Invalid limit or cursor`,
                404: `The user is not a member of the organization`,
            },
        });
    }
    /**
     * Get a resume by ID
     * @param id
     * @param orgId Organization that owns the resumes, from GET /api/orgs
     * @returns any
     * @throws ApiError
     */
    public static resumesControllerFindOne(
        id: string,
        orgId: string,
    ): CancelablePromise<{
        id: string;
        title: string;
        profileDataId: string;
        templateId: string;
        orgId: string;
        createdById: string;
        createdAt: string;
        updatedAt: string;
        settings: {
            /**
             * Allow page breaks between lines of a paragraph
             */
            splitText?: boolean;
            tagStyle?: 'plain' | 'pill';
            accentColor?: string;
            showPhoto?: boolean;
            /**
             * Show the level of each skill after its name
             */
            showSkillLevel?: boolean;
            /**
             * Language of headings, dates and durations
             */
            language?: 'en' | 'es' | 'ru';
        };
    }> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/orgs/{orgId}/resumes/{id}',
            path: {
                'id': id,
                'orgId': orgId,
            },
            errors: {
                404: `Resume not found`,
            },
        });
    }
    /**
     * Update a resume by ID
     * @param id
     * @param orgId Organization that owns the resumes, from GET /api/orgs
     * @param requestBody
     * @returns any
     * @throws ApiError
     */
    public static resumesControllerUpdate(
        id: string,
        orgId: string,
        requestBody: {
            title?: string;
            profileDataId?: string;
            templateId?: string;
            /**
             * Replaces the stored settings as a whole (no merge)
             */
            settings?: {
                /**
                 * Allow page breaks between lines of a paragraph
                 */
                splitText?: boolean;
                tagStyle?: 'plain' | 'pill';
                accentColor?: string;
                showPhoto?: boolean;
                /**
                 * Show the level of each skill after its name
                 */
                showSkillLevel?: boolean;
                /**
                 * Language of headings, dates and durations
                 */
                language?: 'en' | 'es' | 'ru';
            };
        },
    ): CancelablePromise<{
        id: string;
        title: string;
        profileDataId: string;
        templateId: string;
        orgId: string;
        createdById: string;
        createdAt: string;
        updatedAt: string;
        settings: {
            /**
             * Allow page breaks between lines of a paragraph
             */
            splitText?: boolean;
            tagStyle?: 'plain' | 'pill';
            accentColor?: string;
            showPhoto?: boolean;
            /**
             * Show the level of each skill after its name
             */
            showSkillLevel?: boolean;
            /**
             * Language of headings, dates and durations
             */
            language?: 'en' | 'es' | 'ru';
        };
    }> {
        return __request(OpenAPI, {
            method: 'PATCH',
            url: '/api/orgs/{orgId}/resumes/{id}',
            path: {
                'id': id,
                'orgId': orgId,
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
     * @param orgId Organization that owns the resumes, from GET /api/orgs
     * @returns any Resume deleted
     * @throws ApiError
     */
    public static resumesControllerRemove(
        id: string,
        orgId: string,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'DELETE',
            url: '/api/orgs/{orgId}/resumes/{id}',
            path: {
                'id': id,
                'orgId': orgId,
            },
            errors: {
                404: `Resume not found`,
            },
        });
    }
    /**
     * Duplicate a resume
     * Creates a copy in the same organization, titled "<title> (copy)", authored by the current user.
     * @param id
     * @param orgId Organization that owns the resumes, from GET /api/orgs
     * @returns any
     * @throws ApiError
     */
    public static resumesControllerDuplicate(
        id: string,
        orgId: string,
    ): CancelablePromise<{
        id: string;
        title: string;
        profileDataId: string;
        templateId: string;
        orgId: string;
        createdById: string;
        createdAt: string;
        updatedAt: string;
        settings: {
            /**
             * Allow page breaks between lines of a paragraph
             */
            splitText?: boolean;
            tagStyle?: 'plain' | 'pill';
            accentColor?: string;
            showPhoto?: boolean;
            /**
             * Show the level of each skill after its name
             */
            showSkillLevel?: boolean;
            /**
             * Language of headings, dates and durations
             */
            language?: 'en' | 'es' | 'ru';
        };
    }> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/orgs/{orgId}/resumes/{id}/duplicate',
            path: {
                'id': id,
                'orgId': orgId,
            },
            errors: {
                404: `Resume not found`,
            },
        });
    }
}
