import { afterEach, describe, expect, it, vi } from "vitest";
import en from "../../../locales/en.json";
import {
  checkPhotoFile,
  PHOTO_MAX_SOURCE_BYTES,
  PhotoError,
  photoFormat,
  cropPhoto,
  openPhoto,
  type PhotoProblem,
  withCompactPhoto,
} from "./image";

const file = (name: string, type: string, size = 1000) =>
  ({ name, type, size }) as File;

const problemOf = async (promise: Promise<unknown>) => {
  try {
    await promise;
  } catch (error) {
    if (error instanceof PhotoError) return error.problem;
    throw error;
  }
  throw new Error("Expected a PhotoError");
};

describe("photoFormat", () => {
  it("takes the MIME subtype", () => {
    expect(photoFormat(file("a.jpg", "image/heic"))).toBe("HEIC");
    expect(photoFormat(file("a.svg", "image/svg+xml"))).toBe("SVG");
  });

  it("falls back to the extension, then to a question mark", () => {
    expect(photoFormat(file("IMG_0001.heic", ""))).toBe("HEIC");
    expect(photoFormat(file("photo", ""))).toBe("?");
  });
});

describe("checkPhotoFile", () => {
  it("accepts PNG, JPEG, WebP and HEIC within the size limit", () => {
    for (const type of ["image/png", "image/jpeg", "image/webp", "image/heic", "image/heif"]) {
      expect(checkPhotoFile(file("a", type))).toBeUndefined();
    }
  });

  it("knows HEIC by its extension when the browser gives no type", () => {
    expect(checkPhotoFile(file("IMG_0001.HEIC", ""))).toBeUndefined();
    expect(checkPhotoFile(file("IMG_0001", ""))).toEqual({ kind: "unsupported", format: "?" });
  });

  it("names a format that is not supported", () => {
    expect(checkPhotoFile(file("a.svg", "image/svg+xml"))).toEqual({
      kind: "unsupported",
      format: "SVG",
    });
    expect(checkPhotoFile(file("cv.pdf", "application/pdf"))).toEqual({
      kind: "unsupported",
      format: "PDF",
    });
  });

  it("gives the size of a file over the limit in megabytes", () => {
    expect(
      checkPhotoFile(file("a.jpg", "image/jpeg", 23.4 * 1024 * 1024)),
    ).toEqual({ kind: "tooBig", sizeMb: 23.4, maxMb: 20 });
    expect(
      checkPhotoFile(file("a.jpg", "image/jpeg", PHOTO_MAX_SOURCE_BYTES)),
    ).toBeUndefined();
  });
});

describe("openPhoto", () => {
  it("does not open a file that fails the checks", async () => {
    const decode = vi.fn();
    expect(
      await problemOf(
        openPhoto(file("a.svg", "image/svg+xml"), decode),
      ),
    ).toEqual({ kind: "unsupported", format: "SVG" });
    expect(decode).not.toHaveBeenCalled();
  });

  it("reports a file the browser cannot decode as unreadable", async () => {
    const decode = vi.fn().mockRejectedValue(new Error("decode failed"));
    expect(
      await problemOf(openPhoto(file("a.jpg", "image/jpeg"), decode)),
    ).toEqual({ kind: "unreadable" });
  });
});

describe("cropPhoto", () => {
  /** A canvas whose picture is as long as its side, to test the shrinking. */
  const stubCanvas = (lengthOf: (side: number) => number) => {
    const draws: unknown[][] = [];
    const canvas = {
      width: 0,
      height: 0,
      getContext: () => ({
        fillRect: () => undefined,
        drawImage: (...args: unknown[]) => draws.push(args),
      }),
      toDataURL: (type: string) =>
        `data:${type};base64,`.padEnd(lengthOf(canvas.width), "A"),
    };
    vi.stubGlobal("document", { createElement: () => canvas });
    return { canvas, draws };
  };
  const image = (naturalWidth: number, naturalHeight: number) => ({ naturalWidth, naturalHeight }) as HTMLImageElement;
  const whole = (side: number) => ({ x: 0, y: 0, side });
  const decoded = (width: number, height: number) => vi.fn().mockResolvedValue(image(width, height));

  afterEach(() => vi.unstubAllGlobals());

  it("draws the chosen square at 360 px as JPEG", () => {
    const { canvas, draws } = stubCanvas(() => 100);
    const url = cropPhoto(image(1200, 1800), { x: 10, y: 20, side: 900 }, 1000);
    expect(url.startsWith("data:image/jpeg;base64,")).toBe(true);
    expect([canvas.width, canvas.height]).toEqual([360, 360]);
    expect(draws[0]?.slice(1)).toEqual([10, 20, 900, 900, 0, 0, 360, 360]);
  });

  it("does not enlarge a small photo", () => {
    const { canvas } = stubCanvas(() => 100);
    cropPhoto(image(300, 200), whole(200), 1000);
    expect(canvas.width).toBe(200);
  });

  it("makes the photo smaller until it fits", () => {
    const { canvas } = stubCanvas((side) => side * 10);
    cropPhoto(image(800, 800), whole(800), 2000);
    expect(canvas.width).toBe(184);
  });

  it("gives up below the smallest side", async () => {
    stubCanvas((side) => side * 10);
    const cropped = Promise.resolve().then(() => cropPhoto(image(800, 800), whole(800), 500));
    expect(await problemOf(cropped)).toEqual({ kind: "cannotShrink" });
  });

  describe("withCompactPhoto", () => {
    const withPhoto = (image: string) => ({ basics: { name: "Ann", image } });
    const large = withPhoto("data:image/png;base64,".padEnd(130_002, "A"));

    it("makes a large stored photo smaller", async () => {
      stubCanvas(() => 100);
      const result = await withCompactPhoto(large, decoded(400, 400));
      expect(result.basics?.name).toBe("Ann");
      expect(result.basics?.image).toMatch(/^data:image\/jpeg;base64,A+$/);
      expect(result.basics?.image).toHaveLength(100);
    });

    it("leaves a small photo, a link and a resume without a photo", async () => {
      const decode = vi.fn();
      for (const content of [
        withPhoto("data:image/png;base64,AAAA"),
        withPhoto("https://example.com/a.png"),
        {},
      ]) {
        expect(await withCompactPhoto(content, decode)).toBe(content);
      }
      expect(decode).not.toHaveBeenCalled();
    });

    it("keeps a photo it cannot read", async () => {
      const decode = vi.fn().mockRejectedValue(new Error("decode failed"));
      expect(await withCompactPhoto(large, decode)).toBe(large);
    });
  });
});

describe("photo problem messages", () => {
  const kinds: PhotoProblem["kind"][] = [
    "unsupported",
    "tooBig",
    "unreadable",
    "cannotShrink",
  ];

  it("has a text for every problem", () => {
    expect(Object.keys(en.profileEditor.photo.problems).sort()).toEqual(
      [...kinds].sort(),
    );
  });
});
