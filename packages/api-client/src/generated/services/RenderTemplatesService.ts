/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class RenderTemplatesService {
    /**
     * List the built-in resume templates
     * @returns any
     * @throws ApiError
     */
    public static templatesControllerList(): CancelablePromise<Array<{
        id: string;
        /**
         * Name and description per language
         */
        locales: {
            en: {
                name: string;
                description: string;
            };
            es: {
                name: string;
                description: string;
            };
            fr: {
                name: string;
                description: string;
            };
            pt: {
                name: string;
                description: string;
            };
            ru: {
                name: string;
                description: string;
            };
        };
        /**
         * Settings the template offers, each with its default
         */
        settings: {
            tagStyle?: 'plain' | 'pill';
            accentColor?: string;
            showPhoto?: boolean;
            /**
             * Default of showing skill levels
             */
            showSkillLevel?: boolean;
            /**
             * Default of showing durations
             */
            showDuration?: boolean;
            /**
             * Default of smart page breaks
             */
            smartPageBreaks?: boolean;
        };
    }>> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/render/templates',
        });
    }
}
