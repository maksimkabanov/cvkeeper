/* Written by generate-client.mjs: do not edit */
/* eslint-disable */
import { request as __request } from '../../core/request';
export class SkillsService {
    /**
     * The skills of the user with their levels and groups
     * Skills the profiles and the history of the person name are added by themselves; those taken off the list are not.
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static skillsControllerFind(
        signal?: AbortSignal,
    ): Promise<{
        skills: Array<{
            id: string;
            /**
             * The same for every spelling of one technology
             */
            key: string;
            /**
             * Its spellings, in lower case without spaces, dots, `-` and `_`
             */
            spellings: Array<string>;
            name: string;
            /**
             * Null while the person has not set it
             */
            level: number | null;
        }>;
        groups: Array<{
            id: string;
            name: string;
            /**
             * In their order; a skill may be in several groups
             */
            skillIds: Array<string>;
        }>;
    }> {
        return __request({
            method: 'GET',
            url: '/api/skills',
            errors: {
                403: `An account of a company`,
            },
            signal,
        });
    }
    /**
     * Add skills, also to a group
     * @param requestBody
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static skillsControllerAdd(
        requestBody: {
            /**
             * One that is in the list already is not added again
             */
            names: Array<string>;
            /**
             * The group to put them into
             */
            groupId?: string;
        },
        signal?: AbortSignal,
    ): Promise<{
        skills: Array<{
            id: string;
            /**
             * The same for every spelling of one technology
             */
            key: string;
            /**
             * Its spellings, in lower case without spaces, dots, `-` and `_`
             */
            spellings: Array<string>;
            name: string;
            /**
             * Null while the person has not set it
             */
            level: number | null;
        }>;
        groups: Array<{
            id: string;
            name: string;
            /**
             * In their order; a skill may be in several groups
             */
            skillIds: Array<string>;
        }>;
    }> {
        return __request({
            method: 'POST',
            url: '/api/skills',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                403: `An account of a company`,
            },
            signal,
        });
    }
    /**
     * Add an empty group
     * @param requestBody
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static skillsControllerAddGroup(
        requestBody: {
            name: string;
        },
        signal?: AbortSignal,
    ): Promise<{
        skills: Array<{
            id: string;
            /**
             * The same for every spelling of one technology
             */
            key: string;
            /**
             * Its spellings, in lower case without spaces, dots, `-` and `_`
             */
            spellings: Array<string>;
            name: string;
            /**
             * Null while the person has not set it
             */
            level: number | null;
        }>;
        groups: Array<{
            id: string;
            name: string;
            /**
             * In their order; a skill may be in several groups
             */
            skillIds: Array<string>;
        }>;
    }> {
        return __request({
            method: 'POST',
            url: '/api/skills/groups',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                403: `An account of a company`,
                409: `SKILL_GROUP_EXISTS`,
            },
            signal,
        });
    }
    /**
     * Rename a group or change what is in it
     * @param id
     * @param requestBody
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static skillsControllerUpdateGroup(
        id: string,
        requestBody: {
            name?: string;
            /**
             * All skills of the group in their order
             */
            skillIds?: Array<string>;
        },
        signal?: AbortSignal,
    ): Promise<{
        skills: Array<{
            id: string;
            /**
             * The same for every spelling of one technology
             */
            key: string;
            /**
             * Its spellings, in lower case without spaces, dots, `-` and `_`
             */
            spellings: Array<string>;
            name: string;
            /**
             * Null while the person has not set it
             */
            level: number | null;
        }>;
        groups: Array<{
            id: string;
            name: string;
            /**
             * In their order; a skill may be in several groups
             */
            skillIds: Array<string>;
        }>;
    }> {
        return __request({
            method: 'PATCH',
            url: '/api/skills/groups/{id}',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                403: `An account of a company`,
                404: `No such group`,
                409: `SKILL_GROUP_EXISTS`,
            },
            signal,
        });
    }
    /**
     * Delete a group; its skills stay in the list
     * @param id
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static skillsControllerRemoveGroup(
        id: string,
        signal?: AbortSignal,
    ): Promise<{
        skills: Array<{
            id: string;
            /**
             * The same for every spelling of one technology
             */
            key: string;
            /**
             * Its spellings, in lower case without spaces, dots, `-` and `_`
             */
            spellings: Array<string>;
            name: string;
            /**
             * Null while the person has not set it
             */
            level: number | null;
        }>;
        groups: Array<{
            id: string;
            name: string;
            /**
             * In their order; a skill may be in several groups
             */
            skillIds: Array<string>;
        }>;
    }> {
        return __request({
            method: 'DELETE',
            url: '/api/skills/groups/{id}',
            path: {
                'id': id,
            },
            errors: {
                403: `An account of a company`,
                404: `No such group`,
            },
            signal,
        });
    }
    /**
     * Rename a skill or set its level
     * @param id
     * @param requestBody
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static skillsControllerUpdate(
        id: string,
        requestBody: {
            name?: string;
            /**
             * Null takes the level away
             */
            level?: number | null;
        },
        signal?: AbortSignal,
    ): Promise<{
        skills: Array<{
            id: string;
            /**
             * The same for every spelling of one technology
             */
            key: string;
            /**
             * Its spellings, in lower case without spaces, dots, `-` and `_`
             */
            spellings: Array<string>;
            name: string;
            /**
             * Null while the person has not set it
             */
            level: number | null;
        }>;
        groups: Array<{
            id: string;
            name: string;
            /**
             * In their order; a skill may be in several groups
             */
            skillIds: Array<string>;
        }>;
    }> {
        return __request({
            method: 'PATCH',
            url: '/api/skills/{id}',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                403: `An account of a company`,
                404: `No such skill`,
                409: `SKILL_EXISTS`,
            },
            signal,
        });
    }
    /**
     * Take a skill off the list; resumes keep it
     * @param id
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static skillsControllerRemove(
        id: string,
        signal?: AbortSignal,
    ): Promise<{
        skills: Array<{
            id: string;
            /**
             * The same for every spelling of one technology
             */
            key: string;
            /**
             * Its spellings, in lower case without spaces, dots, `-` and `_`
             */
            spellings: Array<string>;
            name: string;
            /**
             * Null while the person has not set it
             */
            level: number | null;
        }>;
        groups: Array<{
            id: string;
            name: string;
            /**
             * In their order; a skill may be in several groups
             */
            skillIds: Array<string>;
        }>;
    }> {
        return __request({
            method: 'DELETE',
            url: '/api/skills/{id}',
            path: {
                'id': id,
            },
            errors: {
                403: `An account of a company`,
                404: `No such skill`,
            },
            signal,
        });
    }
}
