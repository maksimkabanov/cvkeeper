import { AxiosError, AxiosHeaders } from "axios";
import { describe, expect, it, vi } from "vitest";
import { handoverOf, isFileGone, isShareCancelled, shareOf } from "./handover";

const blob = new Blob(["%PDF-"], { type: "application/pdf" });
const pdf = { name: "Ada.pdf", blob, open: () => Promise.resolve() };
const json = { name: "ada.json", blob: new Blob(["{}"], { type: "application/json" }) };
const share = () => Promise.resolve();

describe("handoverOf", () => {
  it("shares a file the system takes", () => {
    const canShare = vi.fn(() => true);
    expect(handoverOf(pdf, { share, canShare })).toBe("share");
    expect(canShare).toHaveBeenCalledWith(shareOf(pdf));
  });

  it.each([
    ["there is no share menu", {}],
    ["the menu takes no files", { share }],
    ["the menu refuses this file", { share, canShare: () => false }],
  ])("opens the address of the file when %s", (_case, browser) => {
    expect(handoverOf(pdf, browser)).toBe("open");
    expect(handoverOf(json, browser)).toBe("none");
  });
});

it("shares a file under its name and type", () => {
  const [file] = shareOf(pdf).files!;
  expect(file).toMatchObject({ name: "Ada.pdf", type: "application/pdf" });
});

it("tells a closed share menu from a failure", () => {
  expect(isShareCancelled(new DOMException("closed", "AbortError"))).toBe(true);
  expect(isShareCancelled(new DOMException("open", "InvalidStateError"))).toBe(true);
  expect(isShareCancelled(new DOMException("no tap", "NotAllowedError"))).toBe(false);
});

it("tells a file that is gone from a lost connection", () => {
  const refusal = (status: number) =>
    new AxiosError("refused", undefined, undefined, undefined, {
      status,
      statusText: "",
      headers: {},
      data: undefined,
      config: { headers: new AxiosHeaders() },
    });
  expect(isFileGone(refusal(404))).toBe(true);
  expect(isFileGone(refusal(502))).toBe(false);
  expect(isFileGone(new AxiosError("Network Error"))).toBe(false);
});
