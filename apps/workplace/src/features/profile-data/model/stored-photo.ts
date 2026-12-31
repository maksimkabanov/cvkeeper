/** Whether `basics.image` is the address of a photo kept by the api. An `<img>` shows it as it is. */
export const isStoredPhoto = (image: string | undefined): image is string =>
  image !== undefined && /^\/api\/photos\/[0-9a-f-]{36}$/.test(image);
