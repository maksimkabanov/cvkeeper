import axios, { type InternalAxiosRequestConfig } from "axios";
import { afterEach, describe, expect, it, vi } from "vitest";
import { forgetPreferences, preferenceOf } from "./features/preferences/preferences";
import { applyLanguage, chooseLanguage, openInterface } from "./language";

function open(address: string, { cookie = "", languages = ["en"] } = {}) {
  const { pathname, search, hash } = new URL(address, "https://cvkeeper.example");
  const document = { cookie };
  const replaceState = vi.fn();
  const locale = openInterface({
    location: { pathname, search, hash },
    history: { state: { idx: 1 }, replaceState },
    document,
    navigator: { languages },
  });
  return {
    locale,
    address: replaceState.mock.lastCall?.[2],
    saved: document.cookie === cookie ? undefined : document.cookie.split(";")[0],
  };
}

describe("openInterface", () => {
  it("opens in the chosen language and saves nothing", () => {
    expect(open("/workplace/profiles", { cookie: "a=1; LANGUAGE=ru" })).toEqual({
      locale: "ru",
      address: undefined,
      saved: undefined,
    });
  });

  it("opens in the language of the browser without a choice, and does not save it", () => {
    expect(open("/workplace", { languages: ["de", "fr-CA"] })).toEqual({
      locale: "fr",
      address: undefined,
      saved: undefined,
    });
  });

  it("goes on in the language of the site, without it in the address", () => {
    expect(open("/ru/workplace/register?a=1#b")).toEqual({
      locale: "ru",
      address: "/workplace/register?a=1#b",
      saved: "LANGUAGE=ru",
    });
  });

  it("keeps the reader's choice when a link names another language", () => {
    expect(open("/ru/workplace/profiles/1", { cookie: "LANGUAGE=es" })).toEqual({
      locale: "es",
      address: "/workplace/profiles/1",
      saved: undefined,
    });
  });

  it("takes a language we do not have out of the address", () => {
    expect(open("/de/workplace", { languages: ["pt-BR"] })).toEqual({
      locale: "pt",
      address: "/workplace",
      saved: undefined,
    });
  });

  it("ignores a broken cookie", () => {
    expect(open("/workplace", { cookie: "LANGUAGE=xx", languages: ["es"] }).locale).toBe("es");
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
    const page = { cookie: "", documentElement: { lang: "en" } };
    vi.stubGlobal("document", page);

    applyLanguage("ru");

    expect(page.documentElement.lang).toBe("ru");
    expect(page.cookie).toBe("");
    expect(await sentLanguage()).toBe("ru");
  });

  it("is saved when it is chosen", async () => {
    const page = { cookie: "", documentElement: { lang: "en" } };
    vi.stubGlobal("document", page);

    chooseLanguage("fr");

    expect(page.cookie).toContain("LANGUAGE=fr;");
    expect(await sentLanguage()).toBe("fr");
    expect(preferenceOf("language")).toBe("fr");
  });
});
