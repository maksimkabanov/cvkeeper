/* Written by generate-client.mjs: do not edit */
/* eslint-disable */
import { request as __request } from '../../core/request';
export class CompanyLookService {
    /**
     * The look new profiles of the company start with
     * For its managers.
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static companyLookControllerFind(
        signal?: AbortSignal,
    ): Promise<{
        /**
         * What a new profile of the company starts with; null while nothing is chosen
         */
        look: {
            /**
             * Id of a template from GET /api/render/templates
             */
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
                 * Show the levels of the skills of the person: as words, or as dots, which a parser may not understand. Without it they are not shown
                 */
                skillLevelStyle?: 'words' | 'dots';
                /**
                 * Show how long each job and separate project lasted after its dates
                 */
                showDuration?: boolean;
                /**
                 * Keep paragraphs, entries and headings together across pages; when off, the content runs on to the next page like plain text
                 */
                smartPageBreaks?: boolean;
                /**
                 * Name the company and the person under every page but the first, with its number; by default only when a company stands above the resume
                 */
                showFooter?: boolean;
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
                language?: 'en' | 'es' | 'ru';
            };
        } | null;
    }> {
        return __request({
            method: 'GET',
            url: '/api/company/look',
            errors: {
                403: `The user may not do this`,
                404: `Companies are off`,
            },
            signal,
        });
    }
    /**
     * Choose the look of the company, or none
     * For its owner. Profiles there are stay as they are.
     * @param requestBody
     * @param signal Stops the request
     * @returns void
     * @throws ApiError
     */
    public static companyLookControllerSet(
        requestBody: {
            /**
             * What a new profile of the company starts with; null while nothing is chosen
             */
            look: {
                /**
                 * Id of a template from GET /api/render/templates
                 */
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
                     * Show the levels of the skills of the person: as words, or as dots, which a parser may not understand. Without it they are not shown
                     */
                    skillLevelStyle?: 'words' | 'dots';
                    /**
                     * Show how long each job and separate project lasted after its dates
                     */
                    showDuration?: boolean;
                    /**
                     * Keep paragraphs, entries and headings together across pages; when off, the content runs on to the next page like plain text
                     */
                    smartPageBreaks?: boolean;
                    /**
                     * Name the company and the person under every page but the first, with its number; by default only when a company stands above the resume
                     */
                    showFooter?: boolean;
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
                    language?: 'en' | 'es' | 'ru';
                };
            } | null;
        },
        signal?: AbortSignal,
    ): Promise<void> {
        return __request({
            method: 'PUT',
            url: '/api/company/look',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `Invalid look, or there is no such template`,
                403: `The user may not do this`,
                404: `Companies are off`,
            },
            signal,
        });
    }
    /**
     * Give the look to all profiles of the company
     * For its owner. Each keeps its language. Readers of links that follow the profiles see it at once.
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static companyLookControllerApply(
        signal?: AbortSignal,
    ): Promise<{
        /**
         * Records that are as asked now, also those that were before
         */
        profiles: number;
    }> {
        return __request({
            method: 'POST',
            url: '/api/company/look/apply',
            errors: {
                400: `The company has no look`,
                403: `The user may not do this`,
                404: `Companies are off`,
            },
            signal,
        });
    }
}
