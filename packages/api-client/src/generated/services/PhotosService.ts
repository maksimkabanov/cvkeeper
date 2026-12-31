/* Written by generate-client.mjs: do not edit */
/* eslint-disable */
import { request as __request } from '../../core/request';
export class PhotosService {
    /**
     * Get a photo of the user or of their company
     * @param id
     * @param signal Stops the request
     * @returns binary The photo
     * @throws ApiError
     */
    public static photosControllerFind(
        id: string,
        signal?: AbortSignal,
    ): Promise<Blob> {
        return __request({
            method: 'GET',
            url: '/api/photos/{id}',
            path: {
                'id': id,
            },
            errors: {
                404: `No such photo`,
            },
            signal,
        });
    }
}
