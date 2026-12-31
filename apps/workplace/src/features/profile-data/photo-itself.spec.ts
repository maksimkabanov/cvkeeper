// @vitest-environment happy-dom
import axios, { AxiosError } from "axios";
import { afterEach, describe, expect, it, vi } from "vitest";
import { withPhotoItself } from "./photo-itself";

const address = (digit: number) => `/api/photos/${String(digit).repeat(8)}-0000-4000-8000-000000000000`;
const resume = (image: string) => ({ basics: { name: "Jane", image } });

afterEach(() => vi.restoreAllMocks());

describe("withPhotoItself", () => {
  it("puts the photo in the place of its address, asked for once", async () => {
    const get = vi.spyOn(axios, "get").mockResolvedValue({ data: new Blob(["photo"], { type: "image/jpeg" }) });

    const expected = resume(`data:image/jpeg;base64,${btoa("photo")}`);
    expect(await withPhotoItself(resume(address(1)))).toEqual(expected);
    expect(await withPhotoItself(resume(address(1)))).toEqual(expected);
    expect(get).toHaveBeenCalledTimes(1);
  });

  it("leaves out a photo that is gone", async () => {
    const response = { status: 404 } as AxiosError["response"];
    vi.spyOn(axios, "get").mockRejectedValue(new AxiosError("gone", "", undefined, undefined, response));

    expect((await withPhotoItself(resume(address(2)))).basics.image).toBeUndefined();
  });

  it("fails without the api, and asks again the next time", async () => {
    vi.spyOn(axios, "get")
      .mockRejectedValueOnce(new AxiosError("offline"))
      .mockResolvedValue({ data: new Blob(["photo"], { type: "image/png" }) });

    await expect(withPhotoItself(resume(address(3)))).rejects.toThrow("offline");
    expect((await withPhotoItself(resume(address(3)))).basics.image).toContain("data:image/png");
  });

  it.each(["https://example.com/me.jpg", "data:image/png;base64,AAAA"])("leaves %s as it is", async (image) => {
    expect(await withPhotoItself(resume(image))).toEqual(resume(image));
  });
});
