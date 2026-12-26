import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { askWhileVisible } from "./use-asking";

const tab = Object.assign(new EventTarget(), { visibilityState: "visible" });
const show = (visibilityState: "visible" | "hidden") => {
  tab.visibilityState = visibilityState;
  tab.dispatchEvent(new Event("visibilitychange"));
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("document", tab);
  tab.visibilityState = "visible";
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("asks only while the tab is in sight, and at once when it comes back", () => {
  const ask = vi.fn(() => Promise.reject(new Error("no answer")));
  const stop = askWhileVisible(ask, 1000);
  vi.advanceTimersByTime(2000);
  expect(ask).toHaveBeenCalledTimes(2);

  show("hidden");
  vi.advanceTimersByTime(60_000);
  expect(ask).toHaveBeenCalledTimes(2);

  show("visible");
  expect(ask).toHaveBeenCalledTimes(3);

  stop();
  show("visible");
  vi.advanceTimersByTime(60_000);
  expect(ask).toHaveBeenCalledTimes(3);
});
