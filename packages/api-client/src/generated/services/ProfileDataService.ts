/* Written by generate-client.mjs: do not edit */
/* eslint-disable */
import { request as __request } from '../../core/request';
export class ProfileDataService {
    /**
     * Create new profile data record
     * @param requestBody
     * @param signal Stops the request
     * @returns any Profile data successfully created
     * @throws ApiError
     */
    public static profileDataControllerCreate(
        requestBody: {
            /**
             * Title of the profile data
             */
            title: string;
            /**
             * The vacancy or project the record is meant for; empty when there is none
             */
            project?: string;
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
             * What the resume looks like. It has no look when not given
             */
            look?: {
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
            };
            /**
             * The employee of the company whose resume it is; null for nobody. Only for records of a company
             */
            employeeId?: string | null;
            /**
             * Whether the employee whose resume it is reads it in their account; INTERNAL when not given
             */
            visibility?: 'INTERNAL' | 'SHARED_WITH_EMPLOYEE';
            /**
             * EDIT lets the employee who sees it propose changes; READ when not given
             */
            employeeAccess?: 'READ' | 'EDIT';
        },
        signal?: AbortSignal,
    ): Promise<{
        id: string;
        title: string;
        project: string;
        content: Record<string, any>;
        isMain: boolean;
        createdById: string;
        organizationId?: string;
        employeeId?: string;
        visibility: 'INTERNAL' | 'SHARED_WITH_EMPLOYEE';
        employeeAccess: 'READ' | 'EDIT';
        createdAt: string;
        updatedAt: string;
        /**
         * What the resume looks like; null until a look is saved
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
        /**
         * Whose resume it is, in a company; null when nobody is chosen
         */
        employee: {
            id: string;
            fullName: string;
        } | null;
    }> {
        return __request({
            method: 'POST',
            url: '/api/profile-data',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                403: `The user has as many records, or different names in them, as they may have`,
            },
            signal,
        });
    }
    /**
     * List profile data records of the user, newest first by default
     * Paged by cursor. Items are summaries without the document: GET /:id for the whole record.
     * @param limit Most items to return
     * @param cursor `nextCursor` of the previous page; omit for the first page
     * @param q Only records whose title, project or name of the employee contains this text, case ignored
     * @param sort The order of the list, or within each group; updated_desc when not given. A cursor belongs to the sort and the group it was made with
     * @param group Keeps records with the same project, basics.label, basics.name or name of the employee together, case and extra spaces ignored: groups by name, records without a value last. By project, the main records are a group of their own, before the others
     * @param employeeId Only records of this employee of the company
     * @param hasRevision Only records with changes that wait for a decision
     * @param tailorable Only records the user may tailor to a vacancy: an employee, those they may propose changes of
     * @param signal Stops the request
     * @returns any A page of summaries
     * @throws ApiError
     */
    public static profileDataControllerFindPage(
        limit: number = 50,
        cursor?: string,
        q?: string,
        sort?: 'updated_desc' | 'created_desc' | 'title_asc' | 'title_desc',
        group?: 'project' | 'label' | 'name' | 'employee',
        employeeId?: string,
        hasRevision?: 'true',
        tailorable?: 'true',
        signal?: AbortSignal,
    ): Promise<{
        items: Array<{
            id: string;
            title: string;
            /**
             * The vacancy or project it is meant for; empty when none
             */
            project: string;
            /**
             * A manager of the company marked it as main; always false for employees
             */
            isMain: boolean;
            createdAt: string;
            updatedAt: string;
            /**
             * Whose resume it is, in a company; null when nobody is chosen
             */
            employee: {
                id: string;
                fullName: string;
            } | null;
            /**
             * Whether that employee sees it
             */
            visibility: 'INTERNAL' | 'SHARED_WITH_EMPLOYEE';
            /**
             * What that employee may do with it while they see it
             */
            employeeAccess: 'READ' | 'EDIT';
            /**
             * The employee proposes changes that wait for a decision
             */
            hasRevision: boolean;
            /**
             * It has links, of any manager in a company; always false for employees
             */
            isShared: boolean;
            /**
             * Edits for a vacancy the user asked for are ready, and the user has not seen them
             */
            editsReady: boolean;
            /**
             * basics.name
             */
            name: string | null;
            /**
             * basics.label
             */
            label: string | null;
            /**
             * Where to load basics.image from: its own http(s) URL, or for an uploaded photo the GET .../photo endpoint (versioned by updatedAt, so it can be cached)
             */
            imageUrl: string | null;
            /**
             * The first 200 characters of basics.summary; null when it is blank
             */
            summary: string | null;
            /**
             * Position of the first work entry
             */
            workPosition: string | null;
            /**
             * Employer of the first work entry
             */
            workName: string | null;
        }>;
        /**
         * Pass as `cursor` for the next page; null on the last page
         */
        nextCursor: string | null;
    }> {
        return __request({
            method: 'GET',
            url: '/api/profile-data',
            query: {
                'limit': limit,
                'cursor': cursor,
                'q': q,
                'sort': sort,
                'group': group,
                'employeeId': employeeId,
                'hasRevision': hasRevision,
                'tailorable': tailorable,
            },
            errors: {
                400: `Invalid limit, cursor, q, sort or group`,
            },
            signal,
        });
    }
    /**
     * All records of a list or of one of its groups, to choose them
     * In the order of the list, without pages.
     * @param q Only records whose title, project or name of the employee contains this text, case ignored
     * @param sort The order of the list, or within each group; updated_desc when not given. A cursor belongs to the sort and the group it was made with
     * @param group Keeps records with the same project, basics.label, basics.name or name of the employee together, case and extra spaces ignored: groups by name, records without a value last. By project, the main records are a group of their own, before the others
     * @param employeeId Only records of this employee of the company
     * @param groupKey Only records of this group of `group`: its value in lower case without extra spaces, empty for those without one, a space for the main records
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static profileDataControllerFindIds(
        q?: string,
        sort?: 'updated_desc' | 'created_desc' | 'title_asc' | 'title_desc',
        group?: 'project' | 'label' | 'name' | 'employee',
        employeeId?: string,
        groupKey?: string,
        signal?: AbortSignal,
    ): Promise<{
        items: Array<{
            id: string;
            /**
             * Whose resume it is, in a company
             */
            employeeId: string | null;
        }>;
    }> {
        return __request({
            method: 'GET',
            url: '/api/profile-data/ids',
            query: {
                'q': q,
                'sort': sort,
                'group': group,
                'employeeId': employeeId,
                'groupKey': groupKey,
            },
            signal,
        });
    }
    /**
     * Suggest a title for a new record
     * @param title
     * @param employeeId Whose resume it will be; left out when of nobody
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static profileDataControllerFreeTitle(
        title: string,
        employeeId?: string,
        signal?: AbortSignal,
    ): Promise<{
        /**
         * The title, or with the first number from 2 that no record of the same employee has: `CV 2`
         */
        title: string;
    }> {
        return __request({
            method: 'GET',
            url: '/api/profile-data/free-title',
            query: {
                'title': title,
                'employeeId': employeeId,
            },
            signal,
        });
    }
    /**
     * Get the uploaded photo (basics.image) of a profile data record
     * Lists link here with ?v=<updatedAt>, so a changed record gets a new URL and the answer can be cached.
     * @param id
     * @param v
     * @param signal Stops the request
     * @returns binary The photo
     * @throws ApiError
     */
    public static profileDataControllerFindPhoto(
        id: string,
        v?: string,
        signal?: AbortSignal,
    ): Promise<Blob> {
        return __request({
            method: 'GET',
            url: '/api/profile-data/{id}/photo',
            path: {
                'id': id,
            },
            query: {
                'v': v,
            },
            errors: {
                404: `Profile data not found, or it has no uploaded photo`,
            },
            signal,
        });
    }
    /**
     * Get profile data record by ID
     * @param id
     * @param signal Stops the request
     * @returns any Profile data record found
     * @throws ApiError
     */
    public static profileDataControllerFindOne(
        id: string,
        signal?: AbortSignal,
    ): Promise<{
        id: string;
        title: string;
        project: string;
        content: Record<string, any>;
        isMain: boolean;
        createdById: string;
        organizationId?: string;
        employeeId?: string;
        visibility: 'INTERNAL' | 'SHARED_WITH_EMPLOYEE';
        employeeAccess: 'READ' | 'EDIT';
        createdAt: string;
        updatedAt: string;
        /**
         * What the resume looks like; null until a look is saved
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
        /**
         * Whose resume it is, in a company; null when nobody is chosen
         */
        employee: {
            id: string;
            fullName: string;
        } | null;
    }> {
        return __request({
            method: 'GET',
            url: '/api/profile-data/{id}',
            path: {
                'id': id,
            },
            errors: {
                404: `Profile data not found`,
            },
            signal,
        });
    }
    /**
     * Update profile data record by ID
     * @param id
     * @param requestBody
     * @param signal Stops the request
     * @returns any Profile data successfully updated
     * @throws ApiError
     */
    public static profileDataControllerUpdate(
        id: string,
        requestBody: {
            /**
             * Title of the profile data
             */
            title?: string;
            /**
             * The vacancy or project the record is meant for; empty when there is none
             */
            project?: string;
            /**
             * A JSON Resume document that replaces the stored one as a whole (no merge). Fields outside the specification are rejected.
             */
            content?: {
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
             * What the resume looks like, also to the readers of links that follow the record. Replaces the stored look as a whole
             */
            look?: {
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
            };
            /**
             * Deletes the links to the record in the same change, so that no reader sees it. A refused change deletes none
             */
            closeLinks?: boolean;
            /**
             * The employee of the company whose resume it is; null for nobody. Only for records of a company
             */
            employeeId?: string | null;
            /**
             * Whether the employee whose resume it is reads it in their account. Needs employeeId in the same request; another employee starts with INTERNAL
             */
            visibility?: 'INTERNAL' | 'SHARED_WITH_EMPLOYEE';
            /**
             * EDIT lets the employee who sees it propose changes. Needs employeeId in the same request; another employee starts with READ
             */
            employeeAccess?: 'READ' | 'EDIT';
            /**
             * `updatedAt` of the record the change started from: a record changed since then gets 409 and stays as it is. Without it the change is stored over whatever is there.
             */
            updatedAt?: string;
        },
        signal?: AbortSignal,
    ): Promise<{
        id: string;
        title: string;
        project: string;
        content: Record<string, any>;
        isMain: boolean;
        createdById: string;
        organizationId?: string;
        employeeId?: string;
        visibility: 'INTERNAL' | 'SHARED_WITH_EMPLOYEE';
        employeeAccess: 'READ' | 'EDIT';
        createdAt: string;
        updatedAt: string;
        /**
         * What the resume looks like; null until a look is saved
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
        /**
         * Whose resume it is, in a company; null when nobody is chosen
         */
        employee: {
            id: string;
            fullName: string;
        } | null;
    }> {
        return __request({
            method: 'PATCH',
            url: '/api/profile-data/{id}',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                403: `The user would have too many different names in the records`,
                404: `Profile data not found`,
                409: `The record was changed since the given \`updatedAt\``,
            },
            signal,
        });
    }
    /**
     * Delete profile data record by ID
     * @param id
     * @param signal Stops the request
     * @returns any Profile data successfully deleted
     * @throws ApiError
     */
    public static profileDataControllerRemove(
        id: string,
        signal?: AbortSignal,
    ): Promise<any> {
        return __request({
            method: 'DELETE',
            url: '/api/profile-data/{id}',
            path: {
                'id': id,
            },
            errors: {
                404: `Profile data not found`,
            },
            signal,
        });
    }
    /**
     * Find a text in the chosen profile data of the user, or in all
     * Shows what POST .../replace would change; stores nothing. Only text is searched, not links, emails, phones, dates or ids.
     * @param requestBody
     * @param signal Stops the request
     * @returns any The matches by record
     * @throws ApiError
     */
    public static profileDataControllerPreviewReplace(
        requestBody: {
            /**
             * Text to find, taken literally
             */
            find: string;
            /**
             * Text to put in its place; an empty one deletes the text
             */
            replacement: string;
            /**
             * Tell upper and lower case apart
             */
            matchCase?: boolean;
            /**
             * Skip matches inside a longer word
             */
            wholeWords?: boolean;
            /**
             * Look only in these records; without it, in all. Those the user may not change are left out
             */
            profileIds?: Array<string>;
        },
        signal?: AbortSignal,
    ): Promise<{
        /**
         * Records with matches, newest first
         */
        profiles: Array<{
            id: string;
            title: string;
            updatedAt: string;
            changes: Array<{
                path: string;
                /**
                 * Name of the list entry the value is in, e.g. the company
                 */
                entry: string | null;
                /**
                 * The current value, cut at the matches
                 */
                segments: Array<{
                    text: string;
                    /**
                     * Whether this piece is to be replaced
                     */
                    match: boolean;
                }>;
                /**
                 * Why the value is removed instead of changed: its list already holds the new one, or nothing is left of it
                 */
                removal: 'duplicate' | 'empty' | null;
                /**
                 * The new value breaks a limit of the document, e.g. it is too long, so it cannot be replaced
                 */
                invalid: boolean;
            }>;
        }>;
        /**
         * There are more matches than one preview shows
         */
        truncated: boolean;
    }> {
        return __request({
            method: 'POST',
            url: '/api/profile-data/replace/preview',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `Invalid find or replacement`,
            },
            signal,
        });
    }
    /**
     * Replace a text in the chosen values of profile data
     * Takes the same text and options as the preview and the values to change from its answer. Changes all of them or none.
     * @param requestBody
     * @param signal Stops the request
     * @returns any How much was changed
     * @throws ApiError
     */
    public static profileDataControllerReplace(
        requestBody: {
            /**
             * Text to find, taken literally
             */
            find: string;
            /**
             * Text to put in its place; an empty one deletes the text
             */
            replacement: string;
            /**
             * Tell upper and lower case apart
             */
            matchCase?: boolean;
            /**
             * Skip matches inside a longer word
             */
            wholeWords?: boolean;
            profiles: Array<{
                id: string;
                /**
                 * `updatedAt` from the preview: a record changed since then gets 409
                 */
                updatedAt: string;
                /**
                 * Paths from the preview of the values to change
                 */
                paths: Array<string>;
            }>;
        },
        signal?: AbortSignal,
    ): Promise<{
        /**
         * Records changed
         */
        profiles: number;
        /**
         * Values changed
         */
        changes: number;
    }> {
        return __request({
            method: 'POST',
            url: '/api/profile-data/replace',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `A path has no match, or its new value would not be valid`,
                403: `The user would have too many different names in the records`,
                409: `A record was changed or deleted since the preview`,
            },
            signal,
        });
    }
    /**
     * Give the chosen profile data one look
     * @param requestBody
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static profileDataControllerChangeLooks(
        requestBody: {
            /**
             * Those the user may not change, or that are gone, are left out
             */
            profileIds: Array<string>;
            /**
             * Replaces the look of each. A resume keeps the language it has; one without any gets that of its text, or the one given here when the text does not tell it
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
            };
        },
        signal?: AbortSignal,
    ): Promise<{
        /**
         * Records that are as asked now, also those that were before
         */
        profiles: number;
    }> {
        return __request({
            method: 'POST',
            url: '/api/profile-data/look',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `Invalid look, or there is no such template`,
                404: `None of them is there`,
            },
            signal,
        });
    }
    /**
     * Say what employees may do with the chosen profile data of them
     * Each names the employee it is for, so that nobody else gets it
     * @param requestBody
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static profileDataControllerShare(
        requestBody: {
            /**
             * Those that are gone, or have another employee by now, are left out
             */
            profiles: Array<{
                id: string;
                /**
                 * Whose resume it was when it was chosen
                 */
                employeeId: string;
            }>;
            /**
             * Whether the employee whose resume it is sees it
             */
            visibility: 'INTERNAL' | 'SHARED_WITH_EMPLOYEE';
            /**
             * EDIT lets the employee who sees it propose changes
             */
            employeeAccess: 'READ' | 'EDIT';
        },
        signal?: AbortSignal,
    ): Promise<{
        /**
         * Records that are as asked now, also those that were before
         */
        profiles: number;
    }> {
        return __request({
            method: 'POST',
            url: '/api/profile-data/sharing',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                403: `The user manages no company`,
                404: `None of them is there, or all have another employee by now`,
            },
            signal,
        });
    }
    /**
     * Copy the chosen profile data of a company for a client
     * Makes all copies or none. They keep the title, the look and the employee, who does not see them
     * @param requestBody
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static profileDataControllerDuplicateMany(
        requestBody: {
            /**
             * Those that are gone are left out
             */
            profileIds: Array<string>;
            /**
             * The client or project the copies are for
             */
            project: string;
        },
        signal?: AbortSignal,
    ): Promise<{
        /**
         * How many copies were made
         */
        profiles: number;
    }> {
        return __request({
            method: 'POST',
            url: '/api/profile-data/duplicate',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                403: `The user manages no company, or it has no room for all`,
                404: `None of them is there`,
            },
            signal,
        });
    }
    /**
     * Mark a profile data record of a company as main, or take it back
     * Does not change `updatedAt`
     * @param id
     * @param requestBody
     * @param signal Stops the request
     * @returns void
     * @throws ApiError
     */
    public static profileDataControllerMarkMain(
        id: string,
        requestBody: {
            isMain: boolean;
        },
        signal?: AbortSignal,
    ): Promise<void> {
        return __request({
            method: 'PUT',
            url: '/api/profile-data/{id}/main',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                403: `The user manages no company`,
                404: `Profile data not found`,
            },
            signal,
        });
    }
    /**
     * Duplicate a profile data record
     * Creates a copy. Without a title it is "<title> (copy)"; the project of the source is not copied.
     * @param id
     * @param requestBody
     * @param signal Stops the request
     * @returns any The new copy
     * @throws ApiError
     */
    public static profileDataControllerDuplicate(
        id: string,
        requestBody?: {
            /**
             * Title of the profile data
             */
            title?: string;
            /**
             * The vacancy or project the record is meant for; empty when there is none
             */
            project?: string;
        },
        signal?: AbortSignal,
    ): Promise<{
        id: string;
        title: string;
        project: string;
        content: Record<string, any>;
        isMain: boolean;
        createdById: string;
        organizationId?: string;
        employeeId?: string;
        visibility: 'INTERNAL' | 'SHARED_WITH_EMPLOYEE';
        employeeAccess: 'READ' | 'EDIT';
        createdAt: string;
        updatedAt: string;
        /**
         * What the resume looks like; null until a look is saved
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
        /**
         * Whose resume it is, in a company; null when nobody is chosen
         */
        employee: {
            id: string;
            fullName: string;
        } | null;
    }> {
        return __request({
            method: 'POST',
            url: '/api/profile-data/{id}/duplicate',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                403: `The user has as many records, or different names in them, as they may have`,
                404: `Profile data not found`,
            },
            signal,
        });
    }
}
