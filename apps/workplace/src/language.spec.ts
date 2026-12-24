import axios, { type InternalAxiosRequestConfig } from "axios";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PreferencesService } from "@repo/api-client";
import { forgetPreferences, loadPreferences, preferenceOf, SAVE_DELAY_MS } from "./features/preferences/preferences";
import { applyLanguage, chooseLanguage, homeAddress, languageShown, openInterface } from "./language";

vi.mock("@repo/api-client", () => ({
  PreferencesService: {
    preferencesControllerFind: vi.fn(),
    preferencesControllerUpdate: vi.fn(),
  },
}));

/** The storage of one tab. */
function tabStorage(language?: string) {
  const items = new Map(language === undefined ? [] : [["language", language]]);
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
  };
}

function open(address: string, { sessionStorage = tabStorage(), languages = ["en"] } = {}) {
  const { pathname, search, hash } = new URL(address, "https://cvkeeper.example");
  const replaceState = vi.fn();
  const locale = openInterface({
    location: { pathname, search, hash },
    history: { state: { idx: 1 }, replaceState },
    sessionStorage,
    navigator: { languages },
  });
  return { locale, address: replaceState.mock.lastCall?.[2] };
}

describe("openInterface", () => {
  it("opens in the language of the browser", () => {
    expect(open("/workplace", { languages: ["de", "fr-CA"] })).toEqual({ locale: "fr", address: undefined });
  });

  it("goes on in the language of the site, without it in the address, also after a reload", () => {
    const sessionStorage = tabStorage();
    expect(open("/ru/workplace/register?a=1#b", { sessionStorage })).toEqual({
      locale: "ru",
      address: "/workplace/register?a=1#b",
    });
    expect(open("/workplace/register?a=1#b", { sessionStorage }).locale).toBe("ru");
  });

  it("takes the language of a new link over the one the tab had", () => {
    expect(open("/es/workplace/login", { sessionStorage: tabStorage("ru") }).locale).toBe("es");
  });

  it("takes a language we do not have out of the address", () => {
    expect(open("/de/workplace", { languages: ["pt-BR"] })).toEqual({ locale: "pt", address: "/workplace" });
  });

  it("ignores a language of the tab we do not have", () => {
    expect(open("/workplace", { sessionStorage: tabStorage("xx"), languages: ["es"] }).locale).toBe("es");
  });

  it("opens when the browser refuses the storage", () => {
    const refuse = () => {
      throw new Error("SecurityError");
    };
    const sessionStorage = { getItem: refuse, setItem: refuse };
    expect(open("/ru/workplace", { sessionStorage }).locale).toBe("ru");
    expect(open("/workplace", { sessionStorage, languages: ["fr"] }).locale).toBe("fr");
  });
});

describe("homeAddress", () => {
  it.each([
    ["the site shows it by itself", "ru", ["ru-RU", "en"], "/"],
    ["the browser wants another one", "ru", ["en-US"], "/ru"],
    ["the site falls back to English", "en", ["de"], "/"],
    ["the browser wants another one than English", "en", ["ru"], "/en"],
  ] as const)("when %s: %s with %s is %s", (_, locale, languages, address) => {
    expect(homeAddress(locale, languages)).toBe(address);
  });
});

describe("the language of the account", () => {
  const find = vi.mocked(PreferencesService.preferencesControllerFind);
  const update = vi.mocked(PreferencesService.preferencesControllerUpdate);
  const stored = (language: string | null) =>
    find.mockResolvedValue({ profileList: null, print: null, language } as Awaited<
      ReturnType<typeof PreferencesService.preferencesControllerFind>
    >);

  beforeEach(() => {
    vi.useFakeTimers();
    update.mockResolvedValue(undefined);
    vi.stubGlobal("window", { sessionStorage: tabStorage() });
    vi.stubGlobal("document", { documentElement: { lang: "en" } });
    forgetPreferences();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.resetAllMocks();
    delete axios.defaults.headers.common["Accept-Language"];
    forgetPreferences();
  });

  it.each([
    ["is that of the form for an account without one", null, undefined, "ru", "ru", ["ru"]],
    ["is not changed by a form in another language", "ru", undefined, "en", "ru", []],
    ["is the one picked on the form, not the one it opened in", null, "fr", "en", "fr", ["fr"]],
  ] as const)("%s", async (_, kept, picked, form, language, saved) => {
    stored(kept);
    if (picked) chooseLanguage(picked);
    await loadPreferences(form);
    await vi.advanceTimersByTimeAsync(SAVE_DELAY_MS);
    expect(preferenceOf("language")).toBe(language);
    expect(update.mock.calls).toEqual(saved.map((language) => [{ language }]));
  });

  it("is not replaced by that of the form when it could not be loaded", async () => {
    find.mockRejectedValue(new Error("502"));
    await loadPreferences("en");
    await vi.advanceTimersByTimeAsync(SAVE_DELAY_MS);
    expect(update).not.toHaveBeenCalled();
  });
});

/** The `Accept-Language` a request goes out with. */
async function sentLanguage() {
  let sent: InternalAxiosRequestConfig | undefined;
  await axios.get("/api/any", {
    adapter: async (config) => {
      sent = config;
      return { data: null, status: 200, statusText: "OK", headers: {}, config };
    },
  });
  return sent?.headers.get("Accept-Language");
}

describe("the language of the interface", () => {
  afterEach(() => {
    delete axios.defaults.headers.common["Accept-Language"];
    vi.unstubAllGlobals();
    forgetPreferences();
  });

  it("goes into the document and every request", async () => {
    const page = { documentElement: { lang: "en" } };
    vi.stubGlobal("document", page);

    applyLanguage("ru");

    expect(page.documentElement.lang).toBe("ru");
    expect(await sentLanguage()).toBe("ru");
  });

  it("stays after a reload of the tab when it is chosen", async () => {
    const sessionStorage = tabStorage();
    vi.stubGlobal("window", { sessionStorage });
    vi.stubGlobal("document", { documentElement: { lang: "en" } });

    languageShown("fr");

    expect(await sentLanguage()).toBe("fr");
    expect(open("/workplace/login", { sessionStorage }).locale).toBe("fr");
  });
});
