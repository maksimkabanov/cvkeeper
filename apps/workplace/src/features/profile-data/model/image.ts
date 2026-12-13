/** Longest side of a resume photo after shrinking, in pixels. */
export const PHOTO_MAX_SIDE = 400;

/** Larger files are not even opened. */
export const PHOTO_MAX_SOURCE_BYTES = 15 * 1024 * 1024;

/** Formats a photo can be uploaded in; it is always saved as JPEG. */
export const PHOTO_TYPES = ["image/png", "image/jpeg", "image/webp"] as const;

/** Why a file could not become a resume photo, to tell the user. */
export type PhotoProblem =
  /** Not PNG, JPEG or WebP, such as HEIC from an iPhone. */
  | { kind: "unsupported"; format: string }
  /** The file is larger than `PHOTO_MAX_SOURCE_BYTES`. */
  | { kind: "tooBig"; sizeMb: number; maxMb: number }
  /** The browser could not decode the file: damaged or not an image. */
  | { kind: "unreadable" }
  /** Even the smallest version does not fit the resume's limit. */
  | { kind: "cannotShrink" };

export class PhotoError extends Error {
  constructor(readonly problem: PhotoProblem) {
    super(`Photo rejected: ${problem.kind}`);
  }
}

type FileInfo = Pick<File, "name" | "type" | "size">;

/** A decoded image that can be drawn on a canvas. */
export type DecodedImage = CanvasImageSource & {
  naturalWidth: number;
  naturalHeight: number;
};

const megabytes = (bytes: number) => Math.round((bytes / 1024 / 1024) * 10) / 10;

/** A short name of the file's format for messages, such as `HEIC`. */
export function photoFormat(file: Pick<File, "name" | "type">): string {
  const subtype = file.type.split("/")[1]?.split(/[+;]/)[0];
  const extension = /\.([a-z0-9]+)$/i.exec(file.name)?.[1];
  return (subtype || extension || "?").toUpperCase();
}

/** The problem visible without opening the file, if there is one. */
export function checkPhotoFile(file: FileInfo): PhotoProblem | undefined {
  if (!(PHOTO_TYPES as readonly string[]).includes(file.type)) {
    return { kind: "unsupported", format: photoFormat(file) };
  }
  if (file.size > PHOTO_MAX_SOURCE_BYTES) {
    return {
      kind: "tooBig",
      sizeMb: megabytes(file.size),
      maxMb: megabytes(PHOTO_MAX_SOURCE_BYTES),
    };
  }
  return undefined;
}

/**
 * Decodes an image file with an `<img>`. `createImageBitmap` is not used:
 * Chromium fails on some ordinary JPEGs (seen with progressive ones) that
 * an `<img>` shows fine.
 */
export async function decodeImage(file: Blob): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    if (!image.naturalWidth || !image.naturalHeight) {
      throw new Error("The image has no size");
    }
    return image;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Turns an image file into a JPEG `data:` URL that fits `maxLength`:
 * scaled down to `PHOTO_MAX_SIDE`, on white (JPEG has no transparency),
 * with quality lowered until it fits. A typical photo ends up at 20–60 KB.
 * Fails with a `PhotoError` that says what is wrong with the file.
 */
export async function photoToDataUrl(
  file: File,
  maxLength: number,
  decode: (file: Blob) => Promise<DecodedImage> = decodeImage,
): Promise<string> {
  const problem = checkPhotoFile(file);
  if (problem) throw new PhotoError(problem);

  let image: DecodedImage;
  try {
    image = await decode(file);
  } catch {
    throw new PhotoError({ kind: "unreadable" });
  }

  let side = PHOTO_MAX_SIDE;
  while (side >= 100) {
    const scale = Math.min(
      1,
      side / Math.max(image.naturalWidth, image.naturalHeight),
    );
    const width = Math.max(1, Math.round(image.naturalWidth * scale));
    const height = Math.max(1, Math.round(image.naturalHeight * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas is not available");
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, width, height);
    context.drawImage(image, 0, 0, width, height);

    for (const quality of [0.88, 0.8, 0.7, 0.6, 0.5]) {
      const url = canvas.toDataURL("image/jpeg", quality);
      if (url.length <= maxLength) return url;
    }
    side = Math.floor(side * 0.75);
  }
  throw new PhotoError({ kind: "cannotShrink" });
}
