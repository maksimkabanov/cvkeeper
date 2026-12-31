/* Written by generate-client.mjs: do not edit */
/* eslint-disable */
import { request as __request } from '../../core/request';
export class EmployeeSkillsService {
    /**
     * The skills of the user as an employee
     * Those the profiles shared with them name, and their proposals.
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static employeeSkillsControllerFindOwn(
        signal?: AbortSignal,
    ): Promise<{
        /**
         * What the profiles name and what has a level, by name
         */
        skills: Array<{
            /**
             * The same for every spelling of one technology
             */
            key: string;
            name: string;
            /**
             * Null while no manager has set or approved one
             */
            level: number | null;
            /**
             * What the employee proposes, until a manager decides
             */
            proposedLevel: number | null;
        }>;
    }> {
        return __request({
            method: 'GET',
            url: '/api/company/my-skills',
            errors: {
                403: `The user is no employee`,
            },
            signal,
        });
    }
    /**
     * Propose a level of a skill, or take the proposal back
     * It counts once a manager has approved it.
     * @param requestBody
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static employeeSkillsControllerPropose(
        requestBody: {
            /**
             * In any usual spelling
             */
            name: string;
            /**
             * Null takes the proposal back
             */
            level: number | null;
        },
        signal?: AbortSignal,
    ): Promise<{
        /**
         * What the profiles name and what has a level, by name
         */
        skills: Array<{
            /**
             * The same for every spelling of one technology
             */
            key: string;
            name: string;
            /**
             * Null while no manager has set or approved one
             */
            level: number | null;
            /**
             * What the employee proposes, until a manager decides
             */
            proposedLevel: number | null;
        }>;
    }> {
        return __request({
            method: 'PUT',
            url: '/api/company/my-skills',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `No profile of theirs names it`,
                403: `The user is no employee`,
            },
            signal,
        });
    }
    /**
     * Employees whose levels wait for a manager
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static employeeSkillsControllerProposals(
        signal?: AbortSignal,
    ): Promise<Array<{
        employeeId: string;
        fullName: string;
        /**
         * Levels that wait
         */
        count: number;
    }>> {
        return __request({
            method: 'GET',
            url: '/api/company/skill-proposals',
            errors: {
                403: `The user manages no company`,
            },
            signal,
        });
    }
    /**
     * The skills of an employee with their levels
     * @param id
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static employeeSkillsControllerFind(
        id: string,
        signal?: AbortSignal,
    ): Promise<{
        /**
         * What the profiles name and what has a level, by name
         */
        skills: Array<{
            /**
             * The same for every spelling of one technology
             */
            key: string;
            name: string;
            /**
             * Null while no manager has set or approved one
             */
            level: number | null;
            /**
             * What the employee proposes, until a manager decides
             */
            proposedLevel: number | null;
        }>;
    }> {
        return __request({
            method: 'GET',
            url: '/api/company/employees/{id}/skills',
            path: {
                'id': id,
            },
            errors: {
                403: `The user manages no company`,
                404: `No such employee`,
            },
            signal,
        });
    }
    /**
     * Set the level of one skill, or take it away
     * Also decides on the level the employee proposes. No resume, link or offer shows it.
     * @param id
     * @param requestBody
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static employeeSkillsControllerSet(
        id: string,
        requestBody: {
            /**
             * In any usual spelling
             */
            name: string;
            /**
             * Null takes the level away; without it the level stays, as when a proposal is refused
             */
            level?: number | null;
            /**
             * The proposal this decides on, as the manager has seen it
             */
            proposedLevel?: number;
        },
        signal?: AbortSignal,
    ): Promise<{
        /**
         * What the profiles name and what has a level, by name
         */
        skills: Array<{
            /**
             * The same for every spelling of one technology
             */
            key: string;
            name: string;
            /**
             * Null while no manager has set or approved one
             */
            level: number | null;
            /**
             * What the employee proposes, until a manager decides
             */
            proposedLevel: number | null;
        }>;
    }> {
        return __request({
            method: 'PUT',
            url: '/api/company/employees/{id}/skills',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                403: `The user manages no company`,
                404: `No such employee`,
                409: `The proposal is another one by now (\`SKILL_CHANGED\`)`,
            },
            signal,
        });
    }
}
