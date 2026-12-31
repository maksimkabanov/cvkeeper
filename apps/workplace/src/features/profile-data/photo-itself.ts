import axios from "axios";
import { setAt } from "./model/document";
import { isStoredPhoto } from "./model/stored-photo";
import type { JsonResume } from "./model/types";

/** By address: a photo never changes, another one has another address. */
const loaded = new Map<string, Promise<string>>();

/** With axios itself: the generated client reads every answer as text. */
async function load(address: string): Promise<string> {
  const { data } = await axios.get<Blob>(address, { responseType: "blob" });
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error ?? new Error("The photo cannot be read"));
    reader.readAsDataURL(data);
  });
}

/**
 * The resume with its photo inside instead of the address of it, for whoever cannot ask the api for one: the renderer
 * and other programs. Without the photo when it is gone.
 */
export async function withPhotoItself<T extends object>(content: T): Promise<T> {
  const address = (content as JsonResume).basics?.image;
  if (!isStoredPhoto(address)) return content;
  let photo = loaded.get(address);
  if (!photo) {
    photo = load(address);
    loaded.set(address, photo);
    // Asked again the next time
    photo.catch(() => loaded.delete(address));
  }
  const image = await photo.catch((error: unknown) => {
    if (axios.isAxiosError(error) && error.response?.status === 404) return undefined;
    throw error;
  });
  return setAt(content, ["basics", "image"], image);
}
