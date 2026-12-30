/* Written by generate-client.mjs: do not edit */
/* eslint-disable */
import { request as __request } from '../../core/request';
export class HealthService {
    /**
     * Health check endpoint
     * @param signal Stops the request
     * @returns any The service is up
     * @throws ApiError
     */
    public static appControllerHealth(
        signal?: AbortSignal,
    ): Promise<any> {
        return __request({
            method: 'GET',
            url: '/',
            signal,
        });
    }
}
