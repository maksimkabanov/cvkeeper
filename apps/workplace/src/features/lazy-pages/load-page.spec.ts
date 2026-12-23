import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { holdUnsaved } from "../unsaved/ask-to-leave";
import { loadPage } from "./load-page";

const gone = new TypeError("Importing a module script failed.");
const missing = () => Promise.reject(gone);

describe("loadPage", () => {
  const reload = vi.fn();
  let stored: Map<string, string>;

  beforeEach(() => {
    reload.mockReset();
    stored = new Map();
    vi.stubGlobal("window", { location: { reload } });
    vi.stubGlobal("navigator", { onLine: true });
    vi.stubGlobal("sessionStorage", {
      getItem: (key: string) => stored.get(key) ?? null,
      setItem: (key: string, value: string) => void stored.set(key, value),
      removeItem: (key: string) => void stored.delete(key),
    });
  });

  afterEach(() => vi.unstubAllGlobals());

  /** What the page shows: the loader ("waiting") or the error page ("failed"). */
  const outcome = (load: () => Promise<unknown>) =>
    Promise.race([
      loadPage(load).then(
        () => "loaded",
        () => "failed",
      ),
      new Promise((resolve) => setTimeout(resolve, 10, "waiting")),
    ]);

  it("reloads once, then lets the error page show", async () => {
    expect(await outcome(missing)).toBe("waiting");
    expect(reload).toHaveBeenCalledTimes(1);

    // The tab after the reload: the same storage, the file is still missing
    expect(await outcome(missing)).toBe("failed");
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it("may reload again for a later deploy, once a page has loaded", async () => {
    await outcome(missing);
    expect(await outcome(() => Promise.resolve("page"))).toBe("loaded");
    expect(await outcome(missing)).toBe("waiting");
    expect(reload).toHaveBeenCalledTimes(2);
  });

  it("does not reload over unsaved changes", async () => {
    const release = holdUnsaved();
    expect(await outcome(missing)).toBe("failed");
    release();
    expect(reload).not.toHaveBeenCalled();
  });

  it("does not reload without a connection, as the app itself would be lost", async () => {
    vi.stubGlobal("navigator", { onLine: false });
    expect(await outcome(missing)).toBe("failed");
    expect(reload).not.toHaveBeenCalled();
  });

  it("does not reload when it cannot remember that it did", async () => {
    vi.stubGlobal("sessionStorage", {
      getItem: () => null,
      setItem: () => {
        throw new Error("The quota has been exceeded.");
      },
      removeItem: () => undefined,
    });
    expect(await outcome(missing)).toBe("failed");
    expect(reload).not.toHaveBeenCalled();
  });
});
