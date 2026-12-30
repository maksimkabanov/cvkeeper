// @vitest-environment happy-dom
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { I18nProvider } from "@repo/i18n";
import { ApiError, OffersService } from "@repo/api-client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import en from "../../../locales/en.json";
import { QueryProvider } from "../../queries/query-provider";
import type { Offer } from "./offers";
import { useOffer } from "./use-offer";

const find = vi.spyOn(OffersService, "offersControllerFindOne");
const titled = (title: string) => ({ id: "1", title }) as Offer;
const refusal = (status: number) =>
  new ApiError({ method: "GET", url: "" }, { url: "", ok: false, status, statusText: "", body: {} }, "refused");

const open = () =>
  renderHook(() => useOffer("1"), {
    wrapper: ({ children }) => (
      <I18nProvider initialDictionary={en} loadDictionary={async () => en} initialLocale="en">
        <QueryProvider>{children}</QueryProvider>
      </I18nProvider>
    ),
  }).result;

beforeEach(() => void find.mockReset().mockResolvedValue(titled("Old") as never));
afterEach(cleanup);

it("sends changes one after another and says why one was refused", async () => {
  const now = open();
  await waitFor(() => expect(now.current.offer?.title).toBe("Old"));
  let refuse!: (error: unknown) => void;
  const second = vi.fn(async () => titled("New"));
  let results!: Promise<(string | undefined)[]>;
  act(() => {
    const first = now.current.change(() => new Promise<Offer>((_, reject) => (refuse = reject)));
    results = Promise.all([first, now.current.change(second)]);
  });
  await waitFor(() => expect(now.current.busy).toBe(true));
  expect(second).not.toHaveBeenCalled();
  await act(async () => refuse(refusal(500)));
  expect(await results).toEqual([expect.any(String), undefined]);
  await waitFor(() => expect(now.current.offer?.title).toBe("New"));
  await waitFor(() => expect(now.current.busy).toBe(false));
});

it("tells a deleted offer from a failure", async () => {
  find.mockRejectedValue(refusal(404));
  const now = open();
  await waitFor(() => expect(now.current.failed).toBe("missing"));
});
