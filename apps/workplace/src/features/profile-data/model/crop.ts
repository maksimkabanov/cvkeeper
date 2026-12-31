/** The part of a photo that is kept: a square, in pixels of the image. */
export type Crop = { x: number; y: number; side: number };

type Size = { width: number; height: number };

/** How many times a photo can be made larger in its frame. */
const MAX_ZOOM = 4;

/** Below this side, in pixels, a photo would be blurred in print. */
const MIN_SIDE = 150;

const within = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

const wholeSide = ({ width, height }: Size) => Math.min(width, height);

/** As large as it can be: from the top of a portrait photo, where the face usually is, and from the middle of a landscape one. */
export function startCrop(size: Size): Crop {
  const side = wholeSide(size);
  return { x: (size.width - side) / 2, y: 0, side };
}

/** The largest zoom of this photo: 1 when it is too small to be zoomed. */
export function maxZoom(size: Size): number {
  return within(wholeSide(size) / MIN_SIDE, 1, MAX_ZOOM);
}

export const zoomOf = (crop: Crop, size: Size) => wholeSide(size) / crop.side;

/** Moves the frame over the photo by pixels of the image, not beyond its edges. */
export function moveCrop(crop: Crop, dx: number, dy: number, size: Size): Crop {
  return {
    side: crop.side,
    x: within(crop.x + dx, 0, size.width - crop.side),
    y: within(crop.y + dy, 0, size.height - crop.side),
  };
}

/** Another zoom around the middle of the frame. */
export function zoomCrop(crop: Crop, zoom: number, size: Size): Crop {
  const side = wholeSide(size) / within(zoom, 1, maxZoom(size));
  const shift = (crop.side - side) / 2;
  return moveCrop({ ...crop, side }, shift, shift, size);
}
