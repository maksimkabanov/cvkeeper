import { decodeImage } from "../profile-data/model/image";

/** SVG becomes a PNG too, so it is drawn at the size it needs. */
const LOGO_TYPES = ["image/png", "image/jpeg", "image/webp", "image/svg+xml"];
export const LOGO_ACCEPT = LOGO_TYPES.join(",");

const SOURCE_MAX_BYTES = 20 * 1024 * 1024;

/** About 200 dpi at the largest size a resume shows it (60 x 14 mm). */
const BOX = { width: 480, height: 112 };

/** Characters of the `data:` URL the api takes. */
const LOGO_MAX_LENGTH = 150_000;

/** The size of a picture inside the box; only a drawing may grow. */
export function logoSize(width: number, height: number, mayGrow: boolean) {
  const scale = Math.min(BOX.width / width, BOX.height / height, mayGrow ? Infinity : 1);
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

/** A picture as a PNG `data:` URL, small enough to be stored. Rejects a file that is none. */
export async function logoToDataUrl(file: File): Promise<string> {
  if (!LOGO_TYPES.includes(file.type) || file.size > SOURCE_MAX_BYTES) {
    throw new Error("Not a picture for a logo");
  }
  const image = await decodeImage(file);
  let { width, height } = logoSize(
    image.naturalWidth,
    image.naturalHeight,
    file.type === "image/svg+xml",
  );
  for (;;) {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas is not available");
    context.imageSmoothingQuality = "high";
    context.drawImage(image, 0, 0, width, height);
    const url = canvas.toDataURL("image/png");
    if (url.length <= LOGO_MAX_LENGTH) return url;
    width = Math.max(1, Math.floor(width * 0.8));
    height = Math.max(1, Math.floor(height * 0.8));
  }
}
