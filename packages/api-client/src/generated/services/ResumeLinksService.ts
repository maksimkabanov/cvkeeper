/* Written by generate-client.mjs: do not edit */
/* eslint-disable */
import { request as __request } from '../../core/request';
export class ResumeLinksService {
    /**
     * Share a profile as a resume by a link
     * Readers see the profile as it was last saved, without the hidden parts.
     * @param requestBody
     * @param signal Stops the request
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
            access?: 'ANYONE' | 'SIGNED_IN';
            /**
             * What readers do not get
             */
            hidden?: Array<'phone' | 'email' | 'photo' | 'references'>;
            /**
             * Readers get nothing that names the person. Only for a profile of a company
             */
            anonymous?: boolean;
            /**
             * Stands instead of the name in an anonymous resume; the initials when empty
             */
            alias?: string;
            /**
             * Readers get the look saved with the profile; templateId and settings count only while it has none
             */
            followsProfile?: boolean;
        },
        signal?: AbortSignal,
    ): Promise<{
        id: string;
        /**
         * false for a link another manager of the company made
         */
        mine: boolean;
        /**
         * false when whoever made it is stopped from sharing: it opens for nobody
         */
        opens: boolean;
        /**
         * The secret part of the address of the page
         */
        code: string;
        /**
         * With `name`, the other address of the page: `/r/<handleName>/<name>`
         */
        handleName: string | null;
        /**
         * null for a link without a name
         */
        name: string | null;
        access: 'ANYONE' | 'SIGNED_IN';
        hidden: Array<'phone' | 'email' | 'photo' | 'references'>;
        anonymous: boolean;
        /**
         * Empty when the initials are shown
         */
        alias: string;
        /**
         * Readers get the look saved with the profile
         */
        followsProfile: boolean;
        /**
         * As readers get it now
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
        profileDataId: string;
        /**
         * Title the profile has now
         */
        profileDataTitle: string;
        /**
         * Whose resume it is, in a company; null when nobody is chosen
         */
        employeeName: string | null;
        createdAt: string;
        updatedAt: string;
    }> {
        return __request({
            method: 'POST',
            url: '/api/resume-links',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `Invalid body, an unknown template, or profile data of another user`,
                403: `The user has as many links as they may have, or is stopped from sharing (\`code\` is \`SHARING_BLOCKED\`)`,
            },
            signal,
        });
    }
    /**
     * List links of the user, the latest change first
     * A manager of a company gets, changes and closes those of all its profiles.
     * @param limit Most items to return
     * @param cursor `nextCursor` of the previous page; omit for the first page
     * @param q Only links whose title of the profile or name of the employee has every word of this text, in any order, case ignored
     * @param profileDataId Only links to this profile
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static resumeLinksControllerFindPage(
        limit: number = 50,
        cursor?: string,
        q?: string,
        profileDataId?: string,
        signal?: AbortSignal,
    ): Promise<{
        /**
         * What the addresses of named links start with; null for who makes no links
         */
        handleName: string | null;
        items: Array<{
            id: string;
            /**
             * false for a link another manager of the company made
             */
            mine: boolean;
            /**
             * false when whoever made it is stopped from sharing: it opens for nobody
             */
            opens: boolean;
            /**
             * The secret part of the address of the page
             */
            code: string;
            /**
             * With `name`, the other address of the page: `/r/<handleName>/<name>`
             */
            handleName: string | null;
            /**
             * null for a link without a name
             */
            name: string | null;
            access: 'ANYONE' | 'SIGNED_IN';
            hidden: Array<'phone' | 'email' | 'photo' | 'references'>;
            anonymous: boolean;
            /**
             * Empty when the initials are shown
             */
            alias: string;
            /**
             * Readers get the look saved with the profile
             */
            followsProfile: boolean;
            /**
             * As readers get it now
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
            profileDataId: string;
            /**
             * Title the profile has now
             */
            profileDataTitle: string;
            /**
             * Whose resume it is, in a company; null when nobody is chosen
             */
            employeeName: string | null;
            createdAt: string;
            updatedAt: string;
        }>;
        /**
         * Pass as `cursor` for the next page; null on the last page
         */
        nextCursor: string | null;
        /**
         * Whether the user is stopped from sharing: the links they made open for nobody
         */
        blocked: boolean;
    }> {
        return __request({
            method: 'GET',
            url: '/api/resume-links',
            query: {
                'limit': limit,
                'cursor': cursor,
                'q': q,
                'profileDataId': profileDataId,
            },
            errors: {
                400: `Invalid limit or cursor`,
            },
            signal,
        });
    }
    /**
     * Which of the profiles have links
     * For a warning before a change that readers would see at once.
     * @param requestBody
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static resumeLinksControllerOfProfiles(
        requestBody: {
            profileIds: Array<string>;
        },
        signal?: AbortSignal,
    ): Promise<{
        /**
         * Only those of the given profiles that have links
         */
        profiles: Array<{
            profileDataId: string;
            /**
             * Readers see it now; false when whoever made its links is stopped from sharing
             */
            opens: boolean;
            /**
             * Readers also see the look saved with it
             */
            showsLook: boolean;
        }>;
    }> {
        return __request({
            method: 'POST',
            url: '/api/resume-links/of-profiles',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `Invalid body`,
            },
            signal,
        });
    }
    /**
     * Change who may read a resume and how it looks
     * @param id
     * @param requestBody
     * @param signal Stops the request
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
            access?: 'ANYONE' | 'SIGNED_IN';
            /**
             * Replaces the stored list as a whole
             */
            hidden?: Array<'phone' | 'email' | 'photo' | 'references'>;
            /**
             * Adds these to the hidden parts, whatever they are now
             */
            hide?: Array<'phone' | 'email' | 'photo' | 'references'>;
            /**
             * Takes these out of the hidden parts, whatever they are now
             */
            show?: Array<'phone' | 'email' | 'photo' | 'references'>;
            /**
             * Readers get nothing that names the person. Only for a profile of a company
             */
            anonymous?: boolean;
            /**
             * Stands instead of the name in an anonymous resume; the initials when empty
             */
            alias?: string;
            /**
             * Whether readers get the look saved with the profile. A change of templateId or settings alone makes it false
             */
            followsProfile?: boolean;
            /**
             * Name of the link in its address, in any alphabet: it is written in Latin letters. Empty takes the name away; the address with the code works either way
             */
            name?: string;
        },
        signal?: AbortSignal,
    ): Promise<{
        id: string;
        /**
         * false for a link another manager of the company made
         */
        mine: boolean;
        /**
         * false when whoever made it is stopped from sharing: it opens for nobody
         */
        opens: boolean;
        /**
         * The secret part of the address of the page
         */
        code: string;
        /**
         * With `name`, the other address of the page: `/r/<handleName>/<name>`
         */
        handleName: string | null;
        /**
         * null for a link without a name
         */
        name: string | null;
        access: 'ANYONE' | 'SIGNED_IN';
        hidden: Array<'phone' | 'email' | 'photo' | 'references'>;
        anonymous: boolean;
        /**
         * Empty when the initials are shown
         */
        alias: string;
        /**
         * Readers get the look saved with the profile
         */
        followsProfile: boolean;
        /**
         * As readers get it now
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
        profileDataId: string;
        /**
         * Title the profile has now
         */
        profileDataTitle: string;
        /**
         * Whose resume it is, in a company; null when nobody is chosen
         */
        employeeName: string | null;
        createdAt: string;
        updatedAt: string;
    }> {
        return __request({
            method: 'PATCH',
            url: '/api/resume-links/{id}',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `Invalid body or template, or a name with no letter or digit for an address`,
                403: `The user is stopped from sharing (\`SHARING_BLOCKED\`), and a colleague made the link`,
                404: `Link not found`,
                409: `Another link of the user or the company has this name`,
            },
            signal,
        });
    }
    /**
     * Close a link for good
     * @param id
     * @param signal Stops the request
     * @returns void
     * @throws ApiError
     */
    public static resumeLinksControllerRemove(
        id: string,
        signal?: AbortSignal,
    ): Promise<void> {
        return __request({
            method: 'DELETE',
            url: '/api/resume-links/{id}',
            path: {
                'id': id,
            },
            errors: {
                404: `Link not found`,
            },
            signal,
        });
    }
}
