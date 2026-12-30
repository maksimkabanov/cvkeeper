/* Written by generate-client.mjs: do not edit */
/* eslint-disable */
import { request as __request } from '../../core/request';
export class RenderService {
    /**
     * Render resume data with a template as a paged HTML document
     * The document lays itself out on A4 pages in the browser and posts `{ type: "cvkeeper:paginated", pages, height }` to its parent window, with `editable` also `marks`: where each marked element is. Show it in a sandboxed iframe (`sandbox="allow-scripts"`, no `allow-same-origin`); printing it gives the same pages as the preview.
     * @param requestBody
     * @param signal Stops the request
     * @returns string The HTML document
     * @throws ApiError
     */
    public static renderControllerPreview(
        requestBody: {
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
                language?: 'en' | 'es' | 'ru';
            };
            /**
             * JSON Resume document, saved or not. Read leniently: fields of the wrong type are left out
             */
            data: Record<string, any>;
            /**
             * A company whose logo and contacts stand above the resume
             */
            brand?: {
                name: string;
                /**
                 * PNG or JPEG as a `data:` URL; the name is shown without it
                 */
                logo?: string;
                website?: string;
                email?: string;
                phone?: string;
            };
            /**
             * Levels of the skills of the person, shown with `skillLevelStyle` after those the resume names
             */
            skillLevels?: Array<{
                /**
                 * Every spelling of it, in lower case without spaces, dots, `-` and `_`
                 */
                names: Array<string>;
                level: number;
            }>;
            /**
             * Mark the elements of the page with the data they show: `data-edit` holds the path of an entry or a list item (`work[0]`, `work[0].highlights[2]`), `data-edit-fields` the fields of it the element shows, separated by spaces. The page looks the same
             */
            editable?: boolean;
        },
        signal?: AbortSignal,
    ): Promise<string> {
        return __request({
            method: 'POST',
            url: '/api/render/preview',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                404: `No template with this id`,
            },
            signal,
        });
    }
    /**
     * A made-up resume in English that fills every field
     * JSON Resume data to show templates with: send it as `data` to `POST /api/render/preview`.
     * @param signal Stops the request
     * @returns any JSON Resume data
     * @throws ApiError
     */
    public static renderControllerSample(
        signal?: AbortSignal,
    ): Promise<Record<string, any>> {
        return __request({
            method: 'GET',
            url: '/api/render/sample',
            signal,
        });
    }
    /**
     * Print resume data with a template to an A4 PDF
     * For the queue of `api` only, which comes with `RENDERER_KEY`. Takes the same body as `POST /api/render/preview` and gives the pages the preview shows. The page is printed without network access: a photo must be a `data:` URL, an https photo is left out.
     * @param requestBody
     * @param signal Stops the request
     * @returns binary The PDF, as an attachment named after the person
     * @throws ApiError
     */
    public static printControllerPdf(
        requestBody: {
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
                language?: 'en' | 'es' | 'ru';
            };
            /**
             * JSON Resume document, saved or not. Read leniently: fields of the wrong type are left out
             */
            data: Record<string, any>;
            /**
             * A company whose logo and contacts stand above the resume
             */
            brand?: {
                name: string;
                /**
                 * PNG or JPEG as a `data:` URL; the name is shown without it
                 */
                logo?: string;
                website?: string;
                email?: string;
                phone?: string;
            };
            /**
             * Levels of the skills of the person, shown with `skillLevelStyle` after those the resume names
             */
            skillLevels?: Array<{
                /**
                 * Every spelling of it, in lower case without spaces, dots, `-` and `_`
                 */
                names: Array<string>;
                level: number;
            }>;
        },
        signal?: AbortSignal,
    ): Promise<Blob> {
        return __request({
            method: 'POST',
            url: '/api/render/pdf',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                404: `No template with this id`,
                503: `Too many prints at once, or the print took too long`,
            },
            signal,
        });
    }
}
