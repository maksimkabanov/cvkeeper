/* Written by generate-client.mjs: do not edit */
/* eslint-disable */
import type { CancelablePromise } from '../../core/CancelablePromise';
import { OpenAPI } from '../../core/OpenAPI';
import { request as __request } from '../../core/request';
export class PreferencesService {
    /**
     * How the user likes the workplace
     * @returns any
     * @throws ApiError
     */
    public static preferencesControllerFind(): CancelablePromise<{
        /**
         * null until the user has chosen
         */
        profileList: {
            sort: 'updated_desc' | 'created_desc' | 'title_asc' | 'title_desc';
            /**
             * Left out: the list has no groups
             */
            group?: 'project' | 'label' | 'name' | 'employee';
        } | null;
        /**
         * null until the user has chosen
         */
        print: {
            templateId?: string;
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
        /**
         * Language of the interface; null until the user has chosen
         */
        language: 'en' | 'es' | 'ru' | null;
        /**
         * Ask before a change that readers of a shared resume see; null until the user has chosen
         */
        warnAboutReaders: boolean | null;
    }> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/preferences',
        });
    }
    /**
     * Change the preferences of the user
     * Each given part replaces the stored one as a whole; the others stay.
     * @param requestBody
     * @returns void
     * @throws ApiError
     */
    public static preferencesControllerUpdate(
        requestBody: {
            profileList?: {
                sort: 'updated_desc' | 'created_desc' | 'title_asc' | 'title_desc';
                /**
                 * Left out: the list has no groups
                 */
                group?: 'project' | 'label' | 'name' | 'employee';
            };
            print?: {
                templateId?: string;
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
            };
            /**
             * Language of the interface
             */
            language?: 'en' | 'es' | 'ru';
            /**
             * Ask before a change that readers of a shared resume see
             */
            warnAboutReaders?: boolean;
        },
    ): CancelablePromise<void> {
        return __request(OpenAPI, {
            method: 'PATCH',
            url: '/api/preferences',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `An unknown field or value`,
            },
        });
    }
}
