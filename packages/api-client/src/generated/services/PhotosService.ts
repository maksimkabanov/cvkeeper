/* Written by generate-client.mjs: do not edit */
/* eslint-disable */
import { request as __request } from '../../core/request';
export class PhotosService {
    /**
     * Store a photo for resumes
     * One that no resume uses is deleted after a week.
     * @param requestBody
     * @param signal Stops the request
     * @returns any
     * @throws ApiError
     */
    public static photosControllerAdd(
        requestBody: {
            /**
             * A PNG or JPEG image as a base64 data URL
             */
            image: string;
        },
        signal?: AbortSignal,
    ): Promise<{
        /**
         * To be stored in `basics.image` of a resume
         */
        url: string;
    }> {
        return __request({
            method: 'POST',
            url: '/api/photos',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                429: `Too many photos in a day`,
            },
            signal,
        });
    }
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
