import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ApiError } from "@repo/api-client";
import { keepHeld, letGo } from "./review-hold";

const start = vi.fn();
const onOutdated = vi.fn();
let end: () => void = () => undefined;

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("window", new EventTarget());
  vi.stubGlobal("document", Object.assign(new EventTarget(), { hidden: false }));
  start.mockReset().mockResolvedValue(undefined);
  onOutdated.mockReset();
});
afterEach(() => {
  end();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

const pass = (minutes: number) => vi.advanceTimersByTimeAsync(minutes * 60_000);

it("holds while the page is read, and lets go of a forgotten one", async () => {
  end = keepHeld(start, onOutdated);
  await pass(5);
  expect(start).toHaveBeenCalledTimes(3);

  await pass(10);
  const asked = start.mock.calls.length;
  await pass(30);
  expect(start).toHaveBeenCalledTimes(asked);

  // Somebody is back at it
  window.dispatchEvent(new Event("pointermove"));
  await pass(0);
  expect(start).toHaveBeenCalledTimes(asked + 1);
});

it("asks to let go only after what was asked before", async () => {
  let answer: () => void = () => undefined;
  start.mockReturnValue(new Promise<void>((resolve) => (answer = resolve)));
  const stop = vi.fn().mockResolvedValue(undefined);
  end = keepHeld(start, onOutdated);
  await pass(0);
  end();
  letGo(stop);
  await pass(0);
  expect(stop).not.toHaveBeenCalled();
  answer();
  await pass(0);
  expect(stop).toHaveBeenCalledOnce();
});

it("tells when the text on the screen is not the latest", async () => {
  start.mockRejectedValue(
    new ApiError(
      { method: "PUT", url: "" },
      { url: "", ok: false, status: 409, statusText: "Conflict", body: {} },
      "Conflict",
    ),
  );
  end = keepHeld(start, onOutdated);
  await pass(0);
  expect(onOutdated).toHaveBeenCalledOnce();
});
