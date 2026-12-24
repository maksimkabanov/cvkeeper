import { setAt } from "./document";
import type { JsonResume } from "./types";

/**
 * Side of the square resume photo after shrinking, in pixels: about 200 dpi
 * at the largest size a template prints it (30 mm).
 */
export const PHOTO_MAX_SIDE = 240;

const JPEG_QUALITY = 0.82;

/** A stored photo with a longer `data:` URL is made smaller on export. */
const COMPACT_PHOTO_LENGTH = 60_000;

/** The photo is not shrunk below this side to fit the limit, in pixels. */
export const PHOTO_MIN_SIDE = 100;

/** Larger files are not even opened. */
export const PHOTO_MAX_SOURCE_BYTES = 20 * 1024 * 1024;

/** Formats a photo can be uploaded in; it is always saved as JPEG. */
const PHOTO_TYPES: readonly string[] = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/heic",
  "image/heif",
];

/** What the file dialog offers: extensions too, as not every system knows the type of HEIC. */
export const PHOTO_ACCEPT = [...PHOTO_TYPES, ".heic", ".heif"].join(",");

/** Why a file could not become a resume photo, to tell the user. */
export type PhotoProblem =
  /** Not one of `PHOTO_TYPES`, such as SVG. */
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

/** Whether the file is a photo of an iPhone. Some browsers give it no type. */
const isHeic = (file: Pick<File, "name" | "type">) =>
  /^image\/hei[cf]$/.test(file.type) || (file.type === "" && /\.hei[cf]$/i.test(file.name));

/** The problem visible without opening the file, if there is one. */
export function checkPhotoFile(file: FileInfo): PhotoProblem | undefined {
  if (!PHOTO_TYPES.includes(file.type) && !isHeic(file)) {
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
 * Decodes an uploaded photo. Only Safari shows HEIC by itself; for other
 * browsers a decoder of a few megabytes is loaded when it is needed.
 */
async function decodePhoto(file: File): Promise<HTMLImageElement> {
  try {
    return await decodeImage(file);
  } catch (error) {
    if (!isHeic(file)) throw error;
    // The build without `new Function`, which a Content-Security-Policy forbids
    const { heicTo } = await import("heic-to/csp");
    return decodeImage(await heicTo({ blob: file, type: "image/jpeg", quality: 0.95 }));
  }
}

/** The part of an image that is kept: a square, a rectangle in source pixels. */
export type CropArea = { x: number; y: number; side: number };

/**
 * The square cut out of a `width` × `height` image: as big as the shorter
 * side, from the top of a portrait image (where the face usually is) and
 * from the left of a landscape one.
 */
export function squareCrop(width: number, height: number): CropArea {
  return { x: 0, y: 0, side: Math.min(width, height) };
}

/** Draws the kept square of an image as a JPEG `data:` URL of at most `maxLength`, if it can fit. */
function drawPhoto(image: DecodedImage, maxLength: number): string | undefined {
  const crop = squareCrop(image.naturalWidth, image.naturalHeight);
  let side = Math.min(PHOTO_MAX_SIDE, crop.side);
  for (;;) {
    const canvas = document.createElement("canvas");
    canvas.width = side;
    canvas.height = side;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas is not available");
    // JPEG has no transparency: without this it would turn black
    context.fillStyle = "#fff";
    context.fillRect(0, 0, side, side);
    context.imageSmoothingQuality = "high";
    context.drawImage(image, crop.x, crop.y, crop.side, crop.side, 0, 0, side, side);

    const url = canvas.toDataURL("image/jpeg", JPEG_QUALITY);
    if (url.length <= maxLength) return url;
    if (side <= PHOTO_MIN_SIDE) return undefined;
    side = Math.max(PHOTO_MIN_SIDE, Math.floor(side * 0.8));
  }
}

/**
 * Turns an image file into a square JPEG `data:` URL that fits `maxLength`:
 * cropped with `squareCrop`, scaled down to `PHOTO_MAX_SIDE` and made
 * smaller until it fits. Fails with a `PhotoError` that says what is wrong
 * with the file.
 */
export async function photoToDataUrl(
  file: File,
  maxLength: number,
  decode: (file: File) => Promise<DecodedImage> = decodePhoto,
): Promise<string> {
  const problem = checkPhotoFile(file);
  if (problem) throw new PhotoError(problem);

  let image: DecodedImage;
  try {
    image = await decode(file);
  } catch {
    throw new PhotoError({ kind: "unreadable" });
  }

  const url = drawPhoto(image, maxLength);
  if (!url) throw new PhotoError({ kind: "cannotShrink" });
  return url;
}

/**
 * The resume with its photo made smaller, for photos saved as a large PNG
 * before uploads were shrunk this much. A photo that cannot be read stays.
 */
export async function withCompactPhoto(
  content: JsonResume,
  decode: (file: Blob) => Promise<DecodedImage> = decodeImage,
): Promise<JsonResume> {
  const image = content.basics?.image;
  if (!image?.startsWith("data:") || image.length <= COMPACT_PHOTO_LENGTH) return content;
  try {
    const blob = await (await fetch(image)).blob();
    const smaller = drawPhoto(await decode(blob), image.length - 1);
    return smaller ? setAt(content, ["basics", "image"], smaller) : content;
  } catch {
    return content;
  }
}
