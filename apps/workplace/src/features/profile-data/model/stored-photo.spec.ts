import { describe, expect, it } from "vitest";
import { withStoredPhoto } from "./stored-photo";

const address = "/api/photos/0b1f5c52-3c0e-4c39-9a4e-0d8b6a1f7a11";
const resume = (image?: string, name = "Jane") => ({ basics: { name, image } });

describe("withStoredPhoto", () => {
  it.each([
    ["names the photo that was sent, and keeps what was typed since", resume("data:a", "Jan"), "data:a", address, address],
    ["keeps another photo chosen meanwhile", resume("data:b", "Jan"), "data:a", address, "data:b"],
    ["keeps a removed photo removed", resume(undefined, "Jan"), "data:a", address, undefined],
    ["keeps a link to another site", resume("https://a.b/c.jpg", "Jan"), "https://a.b/c.jpg", "https://a.b/c.jpg", "https://a.b/c.jpg"],
  ])("%s", (_what, content, sent, stored, image) => {
    expect(withStoredPhoto(content, resume(sent), resume(stored))).toEqual(resume(image, "Jan"));
  });
});
