/* Written by generate-client.mjs: do not edit */
/* eslint-disable */
import { request as __request } from '../../core/request';
export class RenderTemplatesService {
    /**
     * List the built-in resume templates
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static templatesControllerList(
        signal?: AbortSignal,
    ): Promise<Array<{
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
        return __request({
            method: 'GET',
            url: '/api/render/templates',
            signal,
        });
    }
}
