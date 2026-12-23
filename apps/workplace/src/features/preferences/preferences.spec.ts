import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PreferencesService } from "@repo/api-client";
import {
  flushPreferences,
  forgetPreferences,
  LOAD_TIMEOUT_MS,
  loadPreferences,
  preferenceOf,
  SAVE_DELAY_MS,
  SAVE_TIMEOUT_MS,
  setPreference,
} from "./preferences";

vi.mock("@repo/api-client", () => ({
  PreferencesService: {
    preferencesControllerFind: vi.fn(),
    preferencesControllerUpdate: vi.fn(),
  },
}));

const find = vi.mocked(PreferencesService.preferencesControllerFind);
const update = vi.mocked(PreferencesService.preferencesControllerUpdate);
type Stored = Awaited<ReturnType<typeof PreferencesService.preferencesControllerFind>>;

const NOTHING = { profileList: null, print: null, language: null, warnAboutReaders: null } as Stored;
const DEFAULTS = { sort: "updated_desc" };

describe("the preferences", () => {
  beforeEach(async () => {
    vi.useFakeTimers();
    vi.resetAllMocks();
    forgetPreferences();
    find.mockResolvedValue(NOTHING);
    update.mockResolvedValue(undefined);
    await loadPreferences();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("are those the api keeps", async () => {
    find.mockResolvedValue({
      profileList: { sort: "title_asc", group: "project" },
      print: { templateId: "classic", settings: { font: "inter" } },
    } as Stored);
    await loadPreferences();
    expect(preferenceOf("profileList")).toEqual({ sort: "title_asc", group: "project" });
    expect(preferenceOf("print")).toEqual({ templateId: "classic", settings: { font: "inter" } });
  });

  it("are the defaults before the first choice", () => {
    expect(preferenceOf("profileList")).toEqual(DEFAULTS);
    expect(preferenceOf("print")).toEqual({ settings: {} });
  });

  it.each([
    [null, true],
    [true, true],
    [false, false],
  ])("ask about readers unless told not to: %s", async (warnAboutReaders, asks) => {
    find.mockResolvedValue({ ...NOTHING, warnAboutReaders } as Stored);
    await loadPreferences();
    expect(preferenceOf("warnAboutReaders")).toBe(asks);
  });

  it("are the defaults when the api fails", async () => {
    find.mockRejectedValue(new Error("502"));
    await loadPreferences();
    expect(preferenceOf("profileList")).toEqual(DEFAULTS);
  });

  it("do not hold the app back when the api does not answer", async () => {
    find.mockReturnValue(new Promise(() => {}) as ReturnType<typeof find>);
    const loading = loadPreferences();
    await vi.advanceTimersByTimeAsync(LOAD_TIMEOUT_MS);
    await loading;
    expect(preferenceOf("profileList")).toEqual(DEFAULTS);
  });

  it("stay when an older load ends after a newer one", async () => {
    find.mockReturnValueOnce(new Promise(() => {}) as ReturnType<typeof find>);
    const older = loadPreferences();
    find.mockResolvedValue({ ...NOTHING, profileList: { sort: "title_asc" } } as Stored);
    await loadPreferences();
    await vi.advanceTimersByTimeAsync(LOAD_TIMEOUT_MS);
    await older;
    expect(preferenceOf("profileList")).toEqual({ sort: "title_asc" });
  });

  it("send only the last of quick changes, and only the changed part", async () => {
    setPreference("print", { settings: { accentColor: "#111111" } });
    setPreference("print", { settings: { accentColor: "#222222" } });
    expect(preferenceOf("print")).toEqual({ settings: { accentColor: "#222222" } });
    await vi.advanceTimersByTimeAsync(SAVE_DELAY_MS);
    expect(update.mock.calls).toEqual([[{ print: { settings: { accentColor: "#222222" } } }]]);
  });

  it("are sent once, by a request that outlives the page, when it goes away", async () => {
    const send = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("fetch", send);
    setPreference("profileList", { sort: "title_asc" });
    flushPreferences();
    flushPreferences();
    await vi.advanceTimersByTimeAsync(SAVE_DELAY_MS);
    expect(send).toHaveBeenCalledOnce();
    expect(send).toHaveBeenCalledWith(
      "/api/preferences",
      expect.objectContaining({
        method: "PATCH",
        keepalive: true,
        body: JSON.stringify({ profileList: { sort: "title_asc" } }),
      }),
    );
    expect(update).not.toHaveBeenCalled();
  });

  it("that could not be loaded are never overwritten", async () => {
    find.mockRejectedValue(new Error("502"));
    await loadPreferences();
    setPreference("print", { templateId: "simple", settings: {} });
    await vi.advanceTimersByTimeAsync(SAVE_DELAY_MS);
    expect(preferenceOf("print")).toEqual({ templateId: "simple", settings: {} });
    expect(update).not.toHaveBeenCalled();
  });

  it("keep the choice about readers after a failed load, as it wipes nothing", async () => {
    find.mockRejectedValue(new Error("502"));
    await loadPreferences();
    setPreference("warnAboutReaders", false);
    await vi.advanceTimersByTimeAsync(SAVE_DELAY_MS);
    expect(update.mock.calls).toEqual([[{ warnAboutReaders: false }]]);
  });

  it("are saved although an earlier save never ends", async () => {
    update.mockReturnValueOnce(new Promise(() => {}) as ReturnType<typeof update>);
    setPreference("profileList", { sort: "title_asc" });
    await vi.advanceTimersByTimeAsync(SAVE_DELAY_MS);
    setPreference("profileList", { sort: "title_desc" });
    await vi.advanceTimersByTimeAsync(SAVE_DELAY_MS + SAVE_TIMEOUT_MS);
    expect(update).toHaveBeenLastCalledWith({ profileList: { sort: "title_desc" } });
  });

  it("queued behind a slow save never reach the next user", async () => {
    let end: () => void = () => {};
    update.mockReturnValueOnce(
      new Promise<void>((resolve) => {
        end = resolve;
      }) as ReturnType<typeof update>,
    );
    setPreference("profileList", { sort: "title_asc" });
    await vi.advanceTimersByTimeAsync(SAVE_DELAY_MS);
    setPreference("profileList", { sort: "title_desc" });
    await vi.advanceTimersByTimeAsync(SAVE_DELAY_MS);
    await loadPreferences();
    end();
    await vi.advanceTimersByTimeAsync(0);
    expect(update).toHaveBeenCalledTimes(1);
  });

  it("are saved one after another, also after a failed save", async () => {
    let fail: (error: Error) => void = () => {};
    update.mockReturnValueOnce(
      new Promise((_resolve, reject) => {
        fail = reject;
      }) as ReturnType<typeof update>,
    );
    setPreference("profileList", { sort: "title_asc" });
    await vi.advanceTimersByTimeAsync(SAVE_DELAY_MS);
    setPreference("profileList", { sort: "title_desc" });
    await vi.advanceTimersByTimeAsync(SAVE_DELAY_MS);
    expect(update).toHaveBeenCalledTimes(1);
    fail(new Error("offline"));
    await vi.advanceTimersByTimeAsync(0);
    expect(update).toHaveBeenLastCalledWith({ profileList: { sort: "title_desc" } });
  });

  it("of one user never reach the next one", async () => {
    setPreference("profileList", { sort: "title_asc" });
    await loadPreferences();
    await vi.advanceTimersByTimeAsync(SAVE_DELAY_MS);
    expect(preferenceOf("profileList")).toEqual(DEFAULTS);
    expect(update).not.toHaveBeenCalled();
  });

  describe("the language", () => {
    const RUSSIAN = { ...NOTHING, language: "ru" } as Stored;

    it.each([
      ["ru", "ru"],
      [null, undefined],
      ["xx", undefined],
    ])("%s of the api is read as %s", async (language, read) => {
      find.mockResolvedValue({ ...NOTHING, language } as Stored);
      await loadPreferences();
      expect(preferenceOf("language")).toBe(read);
      await vi.advanceTimersByTimeAsync(SAVE_DELAY_MS);
      expect(update).not.toHaveBeenCalled();
    });

    it("picked on the sign-in form takes the place of the stored one", async () => {
      forgetPreferences();
      setPreference("language", "fr");
      await vi.advanceTimersByTimeAsync(SAVE_DELAY_MS);
      expect(update).not.toHaveBeenCalled();

      find.mockResolvedValue(RUSSIAN);
      await loadPreferences();
      expect(preferenceOf("language")).toBe("fr");
      await vi.advanceTimersByTimeAsync(SAVE_DELAY_MS);
      expect(update.mock.calls).toEqual([[{ language: "fr" }]]);
    });

    it("picked while the load runs is kept too", async () => {
      forgetPreferences();
      find.mockResolvedValue(RUSSIAN);
      const loading = loadPreferences();
      setPreference("language", "fr");
      await loading;
      expect(preferenceOf("language")).toBe("fr");
    });

    it.each([
      ["before", true],
      ["after", false],
    ])("picked %s a failed load is saved, as it wipes nothing", async (_when, before) => {
      forgetPreferences();
      find.mockRejectedValue(new Error("502"));
      if (before) setPreference("language", "fr");
      await loadPreferences();
      if (!before) setPreference("language", "fr");
      await vi.advanceTimersByTimeAsync(SAVE_DELAY_MS);
      expect(update.mock.calls).toEqual([[{ language: "fr" }]]);
    });

    it("of one user never reaches the next one", async () => {
      setPreference("language", "fr");
      forgetPreferences();
      find.mockResolvedValue(RUSSIAN);
      await loadPreferences();
      await vi.advanceTimersByTimeAsync(SAVE_DELAY_MS);
      expect(preferenceOf("language")).toBe("ru");
      expect(update).not.toHaveBeenCalled();
    });
  });
});
