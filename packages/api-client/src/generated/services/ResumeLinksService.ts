/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class ResumeLinksService {
    /**
     * Share a profile as a resume by a link
     * Readers see a copy of the profile taken now; `POST /:id/publish` renews it.
     * @param requestBody
     * @returns any
     * @throws ApiError
     */
    public static resumeLinksControllerCreate(
        requestBody: {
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
            access?: 'ANYONE' | 'SIGNED_IN';
            /**
             * What readers do not get
             */
            hidden?: Array<'phone' | 'email' | 'photo' | 'references'>;
        },
    ): CancelablePromise<{
        id: string;
        /**
         * The secret part of the address of the page
         */
        code: string;
        access: 'ANYONE' | 'SIGNED_IN';
        hidden: Array<'phone' | 'email' | 'photo' | 'references'>;
        templateId: string;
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
        profileDataId: string;
        /**
         * Title the profile has now
         */
        profileDataTitle: string;
        /**
         * When the copy that readers see was taken
         */
        publishedAt: string;
        /**
         * Whether the profile differs from what readers see
         */
        outdated: boolean;
        createdAt: string;
        updatedAt: string;
    }> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/resume-links',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `Invalid body, an unknown template, or profile data of another user`,
                403: `The user has as many links as they may have, or an admin has stopped them from sharing (\`code\` is \`SHARING_BLOCKED\`)`,
            },
        });
    }
    /**
     * List links of the user, the latest change first
     * @param limit Most items to return
     * @param cursor `nextCursor` of the previous page; omit for the first page
     * @returns any
     * @throws ApiError
     */
    public static resumeLinksControllerFindPage(
        limit: number = 50,
        cursor?: string,
    ): CancelablePromise<{
        items: Array<{
            id: string;
            /**
             * The secret part of the address of the page
             */
            code: string;
            access: 'ANYONE' | 'SIGNED_IN';
            hidden: Array<'phone' | 'email' | 'photo' | 'references'>;
            templateId: string;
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
            profileDataId: string;
            /**
             * Title the profile has now
             */
            profileDataTitle: string;
            /**
             * When the copy that readers see was taken
             */
            publishedAt: string;
            /**
             * Whether the profile differs from what readers see
             */
            outdated: boolean;
            createdAt: string;
            updatedAt: string;
        }>;
        /**
         * Pass as `cursor` for the next page; null on the last page
         */
        nextCursor: string | null;
        /**
         * Whether an admin has stopped the user from sharing: the links open for nobody
         */
        blocked: boolean;
    }> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/resume-links',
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
     * Change who may read a resume and how it looks
     * @param id
     * @param requestBody
     * @returns any
     * @throws ApiError
     */
    public static resumeLinksControllerUpdate(
        id: string,
        requestBody: {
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
            access?: 'ANYONE' | 'SIGNED_IN';
            /**
             * Replaces the stored list as a whole
             */
            hidden?: Array<'phone' | 'email' | 'photo' | 'references'>;
        },
    ): CancelablePromise<{
        id: string;
        /**
         * The secret part of the address of the page
         */
        code: string;
        access: 'ANYONE' | 'SIGNED_IN';
        hidden: Array<'phone' | 'email' | 'photo' | 'references'>;
        templateId: string;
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
        profileDataId: string;
        /**
         * Title the profile has now
         */
        profileDataTitle: string;
        /**
         * When the copy that readers see was taken
         */
        publishedAt: string;
        /**
         * Whether the profile differs from what readers see
         */
        outdated: boolean;
        createdAt: string;
        updatedAt: string;
    }> {
        return __request(OpenAPI, {
            method: 'PATCH',
            url: '/api/resume-links/{id}',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `Invalid body or template`,
                404: `Link not found`,
            },
        });
    }
    /**
     * Close a link for good
     * @param id
     * @returns void
     * @throws ApiError
     */
    public static resumeLinksControllerRemove(
        id: string,
    ): CancelablePromise<void> {
        return __request(OpenAPI, {
            method: 'DELETE',
            url: '/api/resume-links/{id}',
            path: {
                'id': id,
            },
            errors: {
                404: `Link not found`,
            },
        });
    }
    /**
     * Show readers the profile as it is now
     * @param id
     * @returns any
     * @throws ApiError
     */
    public static resumeLinksControllerPublish(
        id: string,
    ): CancelablePromise<{
        id: string;
        /**
         * The secret part of the address of the page
         */
        code: string;
        access: 'ANYONE' | 'SIGNED_IN';
        hidden: Array<'phone' | 'email' | 'photo' | 'references'>;
        templateId: string;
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
        profileDataId: string;
        /**
         * Title the profile has now
         */
        profileDataTitle: string;
        /**
         * When the copy that readers see was taken
         */
        publishedAt: string;
        /**
         * Whether the profile differs from what readers see
         */
        outdated: boolean;
        createdAt: string;
        updatedAt: string;
    }> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/resume-links/{id}/publish',
            path: {
                'id': id,
            },
            errors: {
                404: `Link not found`,
            },
        });
    }
}
