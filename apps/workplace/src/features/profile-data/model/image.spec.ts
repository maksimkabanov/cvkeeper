import { afterEach, describe, expect, it, vi } from "vitest";
import en from "../../../locales/en.json";
import es from "../../../locales/es.json";
import ru from "../../../locales/ru.json";
import {
  checkPhotoFile,
  PHOTO_MAX_SOURCE_BYTES,
  PhotoError,
  photoFormat,
  photoToDataUrl,
  type PhotoProblem,
  squareCrop,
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
  it("accepts PNG, JPEG and WebP within the size limit", () => {
    for (const type of ["image/png", "image/jpeg", "image/webp"]) {
      expect(checkPhotoFile(file("a", type))).toBeUndefined();
    }
  });

  it("names a format that is not supported", () => {
    expect(checkPhotoFile(file("IMG_0001.HEIC", "image/heic"))).toEqual({
      kind: "unsupported",
      format: "HEIC",
    });
    expect(checkPhotoFile(file("cv.pdf", "application/pdf"))).toEqual({
      kind: "unsupported",
      format: "PDF",
    });
  });

  it("gives the size of a file over the limit in megabytes", () => {
    expect(
      checkPhotoFile(file("a.jpg", "image/jpeg", 23.4 * 1024 * 1024)),
    ).toEqual({ kind: "tooBig", sizeMb: 23.4, maxMb: 5 });
    expect(
      checkPhotoFile(file("a.jpg", "image/jpeg", PHOTO_MAX_SOURCE_BYTES)),
    ).toBeUndefined();
  });
});

describe("photoToDataUrl", () => {
  it("does not open a file that fails the checks", async () => {
    const decode = vi.fn();
    expect(
      await problemOf(
        photoToDataUrl(file("a.heic", "image/heic"), 1000, decode),
      ),
    ).toEqual({ kind: "unsupported", format: "HEIC" });
    expect(decode).not.toHaveBeenCalled();
  });

  it("reports a file the browser cannot decode as unreadable", async () => {
    const decode = vi.fn().mockRejectedValue(new Error("decode failed"));
    expect(
      await problemOf(photoToDataUrl(file("a.jpg", "image/jpeg"), 1000, decode)),
    ).toEqual({ kind: "unreadable" });
  });
});

describe("squareCrop", () => {
  it("keeps the top of a portrait image", () => {
    expect(squareCrop(600, 900)).toEqual({ x: 0, y: 0, side: 600 });
  });

  it("keeps the left of a landscape image", () => {
    expect(squareCrop(1600, 900)).toEqual({ x: 0, y: 0, side: 900 });
  });

  it("keeps a square image whole", () => {
    expect(squareCrop(500, 500)).toEqual({ x: 0, y: 0, side: 500 });
  });
});

describe("photoToDataUrl drawing", () => {
  /** A canvas whose PNG is as long as its side, to test the shrinking. */
  const stubCanvas = (lengthOf: (side: number) => number) => {
    const draws: unknown[][] = [];
    const canvas = {
      width: 0,
      height: 0,
      getContext: () => ({
        drawImage: (...args: unknown[]) => draws.push(args),
      }),
      toDataURL: (type: string) =>
        `data:${type};base64,`.padEnd(lengthOf(canvas.width), "A"),
    };
    vi.stubGlobal("document", { createElement: () => canvas });
    return { canvas, draws };
  };
  const decoded = (naturalWidth: number, naturalHeight: number) =>
    vi.fn().mockResolvedValue({ naturalWidth, naturalHeight });

  afterEach(() => vi.unstubAllGlobals());

  it("draws the top square of a portrait photo at 400 px as PNG", async () => {
    const { canvas, draws } = stubCanvas(() => 100);
    const url = await photoToDataUrl(
      file("a.jpg", "image/jpeg"),
      1000,
      decoded(1200, 1800),
    );
    expect(url.startsWith("data:image/png;base64,")).toBe(true);
    expect([canvas.width, canvas.height]).toEqual([400, 400]);
    expect(draws[0]?.slice(1)).toEqual([0, 0, 1200, 1200, 0, 0, 400, 400]);
  });

  it("does not enlarge a small photo", async () => {
    const { canvas } = stubCanvas(() => 100);
    await photoToDataUrl(file("a.png", "image/png"), 1000, decoded(300, 200));
    expect(canvas.width).toBe(200);
  });

  it("makes the photo smaller until it fits", async () => {
    const { canvas } = stubCanvas((side) => side * 10);
    await photoToDataUrl(file("a.png", "image/png"), 2600, decoded(800, 800));
    expect(canvas.width).toBe(256);
  });

  it("gives up below the smallest side", async () => {
    stubCanvas((side) => side * 10);
    expect(
      await problemOf(
        photoToDataUrl(file("a.png", "image/png"), 500, decoded(800, 800)),
      ),
    ).toEqual({ kind: "cannotShrink" });
  });
});

describe("photo problem messages", () => {
  const kinds: PhotoProblem["kind"][] = [
    "unsupported",
    "tooBig",
    "unreadable",
    "cannotShrink",
  ];

  it.each([
    ["en", en],
    ["ru", ru],
    ["es", es],
  ])("are translated to %s", (_locale, dictionary) => {
    const problems: Record<string, string> =
      dictionary.profileEditor.photo.problems;
    expect(Object.keys(problems).sort()).toEqual([...kinds].sort());
    expect(problems.unsupported).toContain("{format}");
    expect(problems.tooBig).toContain("{sizeMb}");
    expect(problems.tooBig).toContain("{maxMb}");
  });
});
