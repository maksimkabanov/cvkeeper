/* Written by generate-client.mjs: do not edit */
/* eslint-disable */
import { request as __request } from '../../core/request';
export class OffersService {
    /**
     * Offers of the company, the latest change first
     * @param limit Most items to return
     * @param cursor `nextCursor` of the previous page; omit for the first page
     * @param q Only records with every word of it, in any case
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static offersControllerFindPage(
        limit: number = 50,
        cursor?: string,
        q?: string,
        signal?: AbortSignal,
    ): Promise<{
        items: Array<{
            id: string;
            /**
             * The secret part of the address of the page
             */
            code: string;
            title: string;
            clientName: string;
            status: 'DRAFT' | 'OPEN' | 'CLOSED';
            expiresAt: string;
            /**
             * false when an admin stopped whoever made it, or the owner of the company, from sharing: it opens for nobody
             */
            opens: boolean;
            /**
             * How many people it offers
             */
            peopleCount: number;
            createdAt: string;
            updatedAt: string;
        }>;
        /**
         * Pass as `cursor` for the next page; null on the last page
         */
        nextCursor: string | null;
        /**
         * How many offers the company may have
         */
        limit: number;
    }> {
        return __request({
            method: 'GET',
            url: '/api/company/offers',
            query: {
                'limit': limit,
                'cursor': cursor,
                'q': q,
            },
            errors: {
                400: `Invalid limit or cursor`,
                403: `The user manages no company`,
            },
            signal,
        });
    }
    /**
     * Start an offer; clients do not see it yet
     * @param requestBody
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static offersControllerCreate(
        requestBody: {
            title: string;
            /**
             * Whom it is for: a note of the company, readers never get it
             */
            clientName?: string;
            /**
             * What the reader sees above the people; plain text
             */
            intro?: string;
            contactName?: string;
            /**
             * May be empty
             */
            contactEmail?: string;
            /**
             * Whether readers see the rates
             */
            showRates?: boolean;
            access?: 'ANYONE' | 'SIGNED_IN';
            /**
             * When it closes by itself: by default in 30 days, at most 366 days from now
             */
            expiresAt?: string;
            /**
             * Template of all its resumes, from GET /api/render/templates
             */
            templateId: string;
            /**
             * A change replaces the stored settings as a whole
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
        },
        signal?: AbortSignal,
    ): Promise<{
        id: string;
        /**
         * The secret part of the address of the page
         */
        code: string;
        title: string;
        clientName: string;
        status: 'DRAFT' | 'OPEN' | 'CLOSED';
        expiresAt: string;
        /**
         * false when an admin stopped whoever made it, or the owner of the company, from sharing: it opens for nobody
         */
        opens: boolean;
        /**
         * How many people it offers
         */
        peopleCount: number;
        createdAt: string;
        updatedAt: string;
        intro: string;
        contactName: string;
        contactEmail: string;
        showRates: boolean;
        access: 'ANYONE' | 'SIGNED_IN';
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
        /**
         * In their order
         */
        people: Array<{
            id: string;
            profileDataId: string;
            /**
             * Title the profile has now
             */
            profileDataTitle: string;
            /**
             * Name in the resume; may be empty
             */
            name: string;
            role: string;
            summary: string;
            availableFrom: string | null;
            allocation: number | null;
            rate: string;
            anonymous: boolean;
            /**
             * Empty when the initials are shown
             */
            alias: string;
            /**
             * When the resume was taken from the profile
             */
            contentAt: string;
            /**
             * The profile was changed since: see `renewResume`
             */
            profileChanged: boolean;
        }>;
    }> {
        return __request({
            method: 'POST',
            url: '/api/company/offers',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `Invalid body or template`,
                403: `The user manages no company or is stopped from sharing (\`SHARING_BLOCKED\`), or the company has as many offers as it may have`,
            },
            signal,
        });
    }
    /**
     * An offer with its people
     * @param id
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static offersControllerFindOne(
        id: string,
        signal?: AbortSignal,
    ): Promise<{
        id: string;
        /**
         * The secret part of the address of the page
         */
        code: string;
        title: string;
        clientName: string;
        status: 'DRAFT' | 'OPEN' | 'CLOSED';
        expiresAt: string;
        /**
         * false when an admin stopped whoever made it, or the owner of the company, from sharing: it opens for nobody
         */
        opens: boolean;
        /**
         * How many people it offers
         */
        peopleCount: number;
        createdAt: string;
        updatedAt: string;
        intro: string;
        contactName: string;
        contactEmail: string;
        showRates: boolean;
        access: 'ANYONE' | 'SIGNED_IN';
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
        /**
         * In their order
         */
        people: Array<{
            id: string;
            profileDataId: string;
            /**
             * Title the profile has now
             */
            profileDataTitle: string;
            /**
             * Name in the resume; may be empty
             */
            name: string;
            role: string;
            summary: string;
            availableFrom: string | null;
            allocation: number | null;
            rate: string;
            anonymous: boolean;
            /**
             * Empty when the initials are shown
             */
            alias: string;
            /**
             * When the resume was taken from the profile
             */
            contentAt: string;
            /**
             * The profile was changed since: see `renewResume`
             */
            profileChanged: boolean;
        }>;
    }> {
        return __request({
            method: 'GET',
            url: '/api/company/offers/{id}',
            path: {
                'id': id,
            },
            errors: {
                404: `Offer not found`,
            },
            signal,
        });
    }
    /**
     * Change, open or close an offer
     * @param id
     * @param requestBody
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static offersControllerUpdate(
        id: string,
        requestBody: {
            title?: string;
            /**
             * Whom it is for: a note of the company, readers never get it
             */
            clientName?: string;
            /**
             * What the reader sees above the people; plain text
             */
            intro?: string;
            contactName?: string;
            /**
             * May be empty
             */
            contactEmail?: string;
            /**
             * Whether readers see the rates
             */
            showRates?: boolean;
            access?: 'ANYONE' | 'SIGNED_IN';
            /**
             * When it closes by itself: by default in 30 days, at most 366 days from now
             */
            expiresAt?: string;
            /**
             * Template of all its resumes, from GET /api/render/templates
             */
            templateId?: string;
            /**
             * A change replaces the stored settings as a whole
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
            /**
             * Readers get an OPEN one until it ends. Opening one whose end has passed gives it 30 more days
             */
            status?: 'DRAFT' | 'OPEN' | 'CLOSED';
            /**
             * Ids of all its people in their new order
             */
            order?: Array<string>;
        },
        signal?: AbortSignal,
    ): Promise<{
        id: string;
        /**
         * The secret part of the address of the page
         */
        code: string;
        title: string;
        clientName: string;
        status: 'DRAFT' | 'OPEN' | 'CLOSED';
        expiresAt: string;
        /**
         * false when an admin stopped whoever made it, or the owner of the company, from sharing: it opens for nobody
         */
        opens: boolean;
        /**
         * How many people it offers
         */
        peopleCount: number;
        createdAt: string;
        updatedAt: string;
        intro: string;
        contactName: string;
        contactEmail: string;
        showRates: boolean;
        access: 'ANYONE' | 'SIGNED_IN';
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
        /**
         * In their order
         */
        people: Array<{
            id: string;
            profileDataId: string;
            /**
             * Title the profile has now
             */
            profileDataTitle: string;
            /**
             * Name in the resume; may be empty
             */
            name: string;
            role: string;
            summary: string;
            availableFrom: string | null;
            allocation: number | null;
            rate: string;
            anonymous: boolean;
            /**
             * Empty when the initials are shown
             */
            alias: string;
            /**
             * When the resume was taken from the profile
             */
            contentAt: string;
            /**
             * The profile was changed since: see `renewResume`
             */
            profileChanged: boolean;
        }>;
    }> {
        return __request({
            method: 'PATCH',
            url: '/api/company/offers/{id}',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `Invalid body or template`,
                403: `The user is stopped from sharing (\`SHARING_BLOCKED\`)`,
                404: `Offer not found`,
                409: `Opened without people (\`OFFER_EMPTY\`), or \`order\` does not name them all`,
            },
            signal,
        });
    }
    /**
     * Delete an offer; its address never works again
     * @param id
     * @param signal Stops the request
     * @returns void
     * @throws ApiError
     */
    public static offersControllerRemove(
        id: string,
        signal?: AbortSignal,
    ): Promise<void> {
        return __request({
            method: 'DELETE',
            url: '/api/company/offers/{id}',
            path: {
                'id': id,
            },
            errors: {
                404: `Offer not found`,
            },
            signal,
        });
    }
    /**
     * Add people to an offer
     * It keeps a copy of each profile as saved now: later changes of a profile do not reach the client by themselves.
     * @param id
     * @param requestBody
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static offersControllerAddPeople(
        id: string,
        requestBody: {
            /**
             * Profiles of the company. Those in the offer already stay as they are
             */
            profileDataIds: Array<string>;
        },
        signal?: AbortSignal,
    ): Promise<{
        id: string;
        /**
         * The secret part of the address of the page
         */
        code: string;
        title: string;
        clientName: string;
        status: 'DRAFT' | 'OPEN' | 'CLOSED';
        expiresAt: string;
        /**
         * false when an admin stopped whoever made it, or the owner of the company, from sharing: it opens for nobody
         */
        opens: boolean;
        /**
         * How many people it offers
         */
        peopleCount: number;
        createdAt: string;
        updatedAt: string;
        intro: string;
        contactName: string;
        contactEmail: string;
        showRates: boolean;
        access: 'ANYONE' | 'SIGNED_IN';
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
        /**
         * In their order
         */
        people: Array<{
            id: string;
            profileDataId: string;
            /**
             * Title the profile has now
             */
            profileDataTitle: string;
            /**
             * Name in the resume; may be empty
             */
            name: string;
            role: string;
            summary: string;
            availableFrom: string | null;
            allocation: number | null;
            rate: string;
            anonymous: boolean;
            /**
             * Empty when the initials are shown
             */
            alias: string;
            /**
             * When the resume was taken from the profile
             */
            contentAt: string;
            /**
             * The profile was changed since: see `renewResume`
             */
            profileChanged: boolean;
        }>;
    }> {
        return __request({
            method: 'POST',
            url: '/api/company/offers/{id}/people',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `A profile of somebody else`,
                404: `Offer not found`,
                409: `Too many people (\`OFFER_FULL\`), or no room for more resumes in all offers (\`OFFERS_TOO_LARGE\`)`,
            },
            signal,
        });
    }
    /**
     * Change what an offer says of a person
     * @param id
     * @param personId
     * @param requestBody
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static offersControllerUpdatePerson(
        id: string,
        personId: string,
        requestBody: {
            role?: string;
            /**
             * Why this person fits; plain text
             */
            summary?: string;
            /**
             * The first day they can work
             */
            availableFrom?: string | null;
            /**
             * How much of their time is free, in percent
             */
            allocation?: number | null;
            rate?: string;
            /**
             * Readers get nothing that names the person
             */
            anonymous?: boolean;
            /**
             * Stands instead of the name of an anonymous person; the initials when empty
             */
            alias?: string;
            /**
             * Takes the resume from the profile as it is saved now
             */
            renewResume?: boolean;
        },
        signal?: AbortSignal,
    ): Promise<{
        id: string;
        /**
         * The secret part of the address of the page
         */
        code: string;
        title: string;
        clientName: string;
        status: 'DRAFT' | 'OPEN' | 'CLOSED';
        expiresAt: string;
        /**
         * false when an admin stopped whoever made it, or the owner of the company, from sharing: it opens for nobody
         */
        opens: boolean;
        /**
         * How many people it offers
         */
        peopleCount: number;
        createdAt: string;
        updatedAt: string;
        intro: string;
        contactName: string;
        contactEmail: string;
        showRates: boolean;
        access: 'ANYONE' | 'SIGNED_IN';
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
        /**
         * In their order
         */
        people: Array<{
            id: string;
            profileDataId: string;
            /**
             * Title the profile has now
             */
            profileDataTitle: string;
            /**
             * Name in the resume; may be empty
             */
            name: string;
            role: string;
            summary: string;
            availableFrom: string | null;
            allocation: number | null;
            rate: string;
            anonymous: boolean;
            /**
             * Empty when the initials are shown
             */
            alias: string;
            /**
             * When the resume was taken from the profile
             */
            contentAt: string;
            /**
             * The profile was changed since: see `renewResume`
             */
            profileChanged: boolean;
        }>;
    }> {
        return __request({
            method: 'PATCH',
            url: '/api/company/offers/{id}/people/{personId}',
            path: {
                'id': id,
                'personId': personId,
            },
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                404: `Offer or person not found`,
                409: `No room for more resumes in all offers (\`OFFERS_TOO_LARGE\`)`,
            },
            signal,
        });
    }
    /**
     * Take a person out of an offer
     * @param id
     * @param personId
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static offersControllerRemovePerson(
        id: string,
        personId: string,
        signal?: AbortSignal,
    ): Promise<{
        id: string;
        /**
         * The secret part of the address of the page
         */
        code: string;
        title: string;
        clientName: string;
        status: 'DRAFT' | 'OPEN' | 'CLOSED';
        expiresAt: string;
        /**
         * false when an admin stopped whoever made it, or the owner of the company, from sharing: it opens for nobody
         */
        opens: boolean;
        /**
         * How many people it offers
         */
        peopleCount: number;
        createdAt: string;
        updatedAt: string;
        intro: string;
        contactName: string;
        contactEmail: string;
        showRates: boolean;
        access: 'ANYONE' | 'SIGNED_IN';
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
        /**
         * In their order
         */
        people: Array<{
            id: string;
            profileDataId: string;
            /**
             * Title the profile has now
             */
            profileDataTitle: string;
            /**
             * Name in the resume; may be empty
             */
            name: string;
            role: string;
            summary: string;
            availableFrom: string | null;
            allocation: number | null;
            rate: string;
            anonymous: boolean;
            /**
             * Empty when the initials are shown
             */
            alias: string;
            /**
             * When the resume was taken from the profile
             */
            contentAt: string;
            /**
             * The profile was changed since: see `renewResume`
             */
            profileChanged: boolean;
        }>;
    }> {
        return __request({
            method: 'DELETE',
            url: '/api/company/offers/{id}/people/{personId}',
            path: {
                'id': id,
                'personId': personId,
            },
            errors: {
                404: `Offer or person not found`,
                409: `The last person of an open offer (\`OFFER_EMPTY\`)`,
            },
            signal,
        });
    }
}
