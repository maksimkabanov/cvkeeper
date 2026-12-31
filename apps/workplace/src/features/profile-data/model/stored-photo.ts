import { setAt } from "./document";
import type { JsonResume } from "./types";

/** Whether `basics.image` is the address of a photo kept by the api. An `<img>` shows it as it is. */
export const isStoredPhoto = (image: string | undefined): image is string =>
  image !== undefined && /^\/api\/photos\/[0-9a-f-]{36}$/.test(image);

/** Whether the document holds the photo itself: one just chosen, or not saved since photos are kept apart. */
export const holdsPhoto = (content: JsonResume) => content.basics?.image?.startsWith("data:") ?? false;

/**
 * The api takes a photo out of the document it stores and names it by address. This is `content` with that address
 * instead of the photo that was sent, so that the next save does not send it again. Another photo chosen meanwhile stays.
 */
export function withStoredPhoto(content: JsonResume, sent: JsonResume, stored: JsonResume): JsonResume {
  const address = stored.basics?.image;
  return holdsPhoto(sent) && content.basics?.image === sent.basics?.image && isStoredPhoto(address)
    ? setAt(content, ["basics", "image"], address)
    : content;
}
