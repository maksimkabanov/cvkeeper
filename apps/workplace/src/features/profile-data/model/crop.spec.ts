import { describe, expect, it } from "vitest";
import { maxZoom, moveCrop, startCrop, zoomCrop, zoomOf } from "./crop";

const size = { width: 1600, height: 900 };

describe("startCrop", () => {
  it.each([
    ["the top of a portrait photo", { width: 600, height: 900 }, { x: 0, y: 0, side: 600 }],
    ["the middle of a landscape photo", size, { x: 350, y: 0, side: 900 }],
    ["a square photo whole", { width: 500, height: 500 }, { x: 0, y: 0, side: 500 }],
  ])("keeps %s", (_what, photo, crop) => {
    expect(startCrop(photo)).toEqual(crop);
  });
});

describe("moveCrop", () => {
  it("stops at the edges of the photo", () => {
    const start = startCrop(size);
    expect(moveCrop(start, 100, 100, size)).toEqual({ x: 450, y: 0, side: 900 });
    expect(moveCrop(start, 9999, 0, size).x).toBe(700);
    expect(moveCrop(start, -9999, 0, size).x).toBe(0);
  });
});

describe("zoomCrop", () => {
  it("zooms around the middle of the frame, and back", () => {
    const near = zoomCrop(startCrop(size), 2, size);
    expect(near).toEqual({ x: 575, y: 225, side: 450 });
    expect(zoomOf(near, size)).toBe(2);
  });

  it("keeps the frame on the photo when it grows at an edge", () => {
    const corner = moveCrop(zoomCrop(startCrop(size), 4, size), 9999, 9999, size);
    expect(zoomCrop(corner, 1, size)).toEqual({ x: 700, y: 0, side: 900 });
  });

  it("does not zoom a small photo until it is blurred", () => {
    expect(maxZoom({ width: 300, height: 400 })).toBe(2);
    expect(maxZoom({ width: 100, height: 100 })).toBe(1);
    expect(zoomCrop(startCrop({ width: 300, height: 300 }), 4, { width: 300, height: 300 }).side).toBe(150);
  });
});
