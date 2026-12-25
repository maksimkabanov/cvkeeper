/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class PlanService {
    /**
     * The plan of the user and what is left of it
     * @returns any
     * @throws ApiError
     */
    public static planControllerPlan(): CancelablePromise<{
        plan: 'FREE' | 'PLUS' | 'AI' | 'COMPANY_25' | 'COMPANY_100' | 'COMPANY_300';
        /**
         * When it ends; absent when it has no end
         */
        endsAt?: string;
        /**
         * Whether the plan and the limits are those of the company, which all its people share
         */
        company: boolean;
        /**
         * The plan after `endsAt`; absent when that is FREE
         */
        next?: {
            plan: 'FREE' | 'PLUS' | 'AI' | 'COMPANY_25' | 'COMPANY_100' | 'COMPANY_300';
            /**
             * When it ends; absent when it has no end
             */
            endsAt?: string;
        };
        limits: {
            profiles: {
                limit: number;
                /**
                 * May be above the limit, after the end of a larger plan
                 */
                used: number;
            };
            links: {
                limit: number;
                /**
                 * May be above the limit, after the end of a larger plan
                 */
                used: number;
            };
            parses: {
                limit: number;
                /**
                 * Length of the period in days
                 */
                days: number;
                remaining: number;
                /**
                 * When the whole limit is available again, if any of it is used
                 */
                renewsAt?: string;
            };
            prints: {
                limit: number;
                /**
                 * Length of the period in days
                 */
                days: number;
                remaining: number;
                /**
                 * When the whole limit is available again, if any of it is used
                 */
                renewsAt?: string;
            };
            aiActions: {
                limit: number;
                /**
                 * Length of the period in days
                 */
                days: number;
                remaining: number;
                /**
                 * When the whole limit is available again, if any of it is used
                 */
                renewsAt?: string;
            };
            /**
             * Of a company only
             */
            employees?: {
                limit: number;
                /**
                 * May be above the limit, after the end of a larger plan
                 */
                used: number;
            };
        };
    }> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/plan',
        });
    }
}
