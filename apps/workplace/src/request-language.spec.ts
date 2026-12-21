import axios, { type InternalAxiosRequestConfig } from "axios";
import { afterEach, describe, expect, it } from "vitest";
import { sendInterfaceLanguage } from "./request-language";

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

describe("sendInterfaceLanguage", () => {
  afterEach(() => {
    delete axios.defaults.headers.common["Accept-Language"];
  });

  it("sends the language of the address", async () => {
    sendInterfaceLanguage("/ru/workplace/account");
    expect(await sentLanguage()).toBe("ru");
  });

  it("sends English for an address without a language", async () => {
    sendInterfaceLanguage("/workplace");
    expect(await sentLanguage()).toBe("en");
  });
});
