/* Written by generate-client.mjs: do not edit */
/* eslint-disable */
import type { CancelablePromise } from '../../core/CancelablePromise';
import { OpenAPI } from '../../core/OpenAPI';
import { request as __request } from '../../core/request';
export class HealthService {
    /**
     * Health check endpoint
     * @returns any The service is up
     * @throws ApiError
     */
    public static appControllerHealth(): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/',
        });
    }
}
