/** Longest side of a resume photo after shrinking, in pixels. */
export const PHOTO_MAX_SIDE = 400;

/** Larger files are not even opened. */
export const PHOTO_MAX_SOURCE_BYTES = 15 * 1024 * 1024;

export class PhotoTooLargeError extends Error {}

/**
 * Turns an image file into a JPEG `data:` URL that fits `maxLength`:
 * scaled down to `PHOTO_MAX_SIDE`, on white (JPEG has no transparency),
 * with quality lowered until it fits. A typical photo ends up at 20–60 KB.
 */
export async function photoToDataUrl(
  file: File,
  maxLength: number,
): Promise<string> {
  if (file.size > PHOTO_MAX_SOURCE_BYTES) throw new PhotoTooLargeError();

  const bitmap = await createImageBitmap(file);
  try {
    let side = PHOTO_MAX_SIDE;
    while (side >= 100) {
      const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height));
      const width = Math.max(1, Math.round(bitmap.width * scale));
      const height = Math.max(1, Math.round(bitmap.height * scale));

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Canvas is not available");
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, width, height);
      context.drawImage(bitmap, 0, 0, width, height);

      for (const quality of [0.88, 0.8, 0.7, 0.6, 0.5]) {
        const url = canvas.toDataURL("image/jpeg", quality);
        if (url.length <= maxLength) return url;
      }
      side = Math.floor(side * 0.75);
    }
    throw new PhotoTooLargeError();
  } finally {
    bitmap.close();
  }
}
