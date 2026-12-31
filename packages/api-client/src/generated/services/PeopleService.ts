/* Written by generate-client.mjs: do not edit */
/* eslint-disable */
import { request as __request } from '../../core/request';
export class PeopleService {
    /**
     * Find people of the company by what their profiles say
     * At least one thing must be asked for. Usual spellings of a technology and its versions count as one.
     * @param requestBody
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static peopleControllerSearch(
        requestBody: {
            skills?: Array<{
                name: string;
                /**
                 * At least this level; who has none that is approved is in `withoutLevel`
                 */
                level?: number;
            }>;
            /**
             * Words of one job title, now or before, in any order
             */
            title?: string;
            language?: {
                /**
                 * The name of the language in any language of resumes
                 */
                name: string;
                /**
                 * At least this level; a resume whose words name no level is left out
                 */
                level?: 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2' | 'NATIVE';
            };
            /**
             * Words that stand anywhere in the resume
             */
            text?: string;
        },
        signal?: AbortSignal,
    ): Promise<{
        /**
         * Those with the most time in the technologies asked for first, then those with the latest profiles
         */
        items: Array<{
            /**
             * Null for a profile nobody is chosen for
             */
            employee: {
                id: string;
                fullName: string;
            } | null;
            /**
             * Of the skills, in the order they were asked for
             */
            levels: Array<{
                /**
                 * The skill as it was asked for
                 */
                name: string;
                /**
                 * Set or approved by a manager
                 */
                level: number | null;
            }>;
            /**
             * Their profiles that fit, the most fitting first
             */
            profiles: Array<{
                id: string;
                title: string;
                project: string;
                /**
                 * basics.name
                 */
                name: string | null;
                /**
                 * basics.label
                 */
                label: string | null;
                updatedAt: string;
                /**
                 * In the order they were asked for
                 */
                skills: Array<{
                    /**
                     * As it was asked for
                     */
                    name: string;
                    /**
                     * Months in the entries, overlapping ones counted once; 0 when only the section of skills names it
                     */
                    months: number;
                    entries: Array<{
                        section: 'work' | 'projects';
                        name: string | null;
                        /**
                         * Of a job
                         */
                        position: string | null;
                        /**
                         * Without it the entry does not count
                         */
                        startDate: string | null;
                        endDate: string | null;
                    }>;
                }>;
                language: {
                    language: string;
                    fluency: string | null;
                } | null;
            }>;
        }>;
        /**
         * How many people fit in all
         */
        total: number;
        /**
         * Those who fit but for a level nobody has set, in the same order
         */
        withoutLevel: Array<{
            /**
             * Null for a profile nobody is chosen for
             */
            employee: {
                id: string;
                fullName: string;
            } | null;
            /**
             * Of the skills, in the order they were asked for
             */
            levels: Array<{
                /**
                 * The skill as it was asked for
                 */
                name: string;
                /**
                 * Set or approved by a manager
                 */
                level: number | null;
            }>;
            /**
             * Their profiles that fit, the most fitting first
             */
            profiles: Array<{
                id: string;
                title: string;
                project: string;
                /**
                 * basics.name
                 */
                name: string | null;
                /**
                 * basics.label
                 */
                label: string | null;
                updatedAt: string;
                /**
                 * In the order they were asked for
                 */
                skills: Array<{
                    /**
                     * As it was asked for
                     */
                    name: string;
                    /**
                     * Months in the entries, overlapping ones counted once; 0 when only the section of skills names it
                     */
                    months: number;
                    entries: Array<{
                        section: 'work' | 'projects';
                        name: string | null;
                        /**
                         * Of a job
                         */
                        position: string | null;
                        /**
                         * Without it the entry does not count
                         */
                        startDate: string | null;
                        endDate: string | null;
                    }>;
                }>;
                language: {
                    language: string;
                    fluency: string | null;
                } | null;
            }>;
        }>;
        /**
         * How many these are in all
         */
        withoutLevelTotal: number;
    }> {
        return __request({
            method: 'POST',
            url: '/api/company/people/search',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `Nothing is asked for`,
                403: `The user manages no company`,
            },
            signal,
        });
    }
}
