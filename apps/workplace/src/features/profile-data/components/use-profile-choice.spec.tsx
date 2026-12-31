// @vitest-environment happy-dom
import { act, cleanup, renderHook } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, expect, it, vi } from "vitest";
import { useProfileChoice } from "./use-profile-choice";

afterEach(cleanup);

const onFail = vi.fn();
const open = () =>
  renderHook(({ scope }) => useProfileChoice({ allowed: () => true, scope, onFail }), {
    initialProps: { scope: "" },
    wrapper: ({ children }) => <MemoryRouter initialEntries={["/profiles?choose=any"]}>{children}</MemoryRouter>,
  });
const answer = (...ids: string[]) => ({ items: ids.map((id) => ({ id })) });
/** The first page of the list. */
const shown = { shown: ["a", "b"], whole: false };

it("chooses also those on pages that are not loaded, and lets all of them go at once", async () => {
  const { result } = open();
  act(() => result.current.choose(["a", "b"], true));
  // There are more than these two
  expect(result.current.boxOver(shown)).toEqual({ checked: false, indeterminate: true });
  await act(() => result.current.fill(async () => answer("a", "b", "c")));
  expect([...result.current.chosen]).toEqual(["a", "b", "c"]);
  expect(result.current.boxOver(shown)).toEqual({ checked: true, indeterminate: false });

  act(() => result.current.choose(["c"], false));
  expect(result.current.boxOver(shown)).toEqual({ checked: false, indeterminate: true });
  act(() => result.current.choose(result.current.known(shown).ids, false));
  expect(result.current.chosen.size).toBe(0);
});

it("knows all of one group, not of the others", async () => {
  const { result } = open();
  await act(() => result.current.fill(async () => answer("a", "c"), "bank"));
  expect(result.current.known({ key: "bank", shown: ["a"], whole: false })).toEqual({ ids: ["a", "c"], complete: true });
  expect(result.current.known({ key: "shop", shown: ["b"], whole: false }).complete).toBe(false);
  expect(result.current.known(shown).complete).toBe(false);
});

it.each(["another search", "a choice that is over"])("chooses nothing with an answer that comes after %s", async (after) => {
  const { result, rerender } = open();
  let late!: () => void;
  let filling!: Promise<void>;
  act(() => {
    filling = result.current.fill(() => new Promise((resolve) => (late = () => resolve(answer("a")))));
  });
  expect(result.current.filling).toBe(true);
  if (after === "another search") rerender({ scope: "x" });
  else act(() => result.current.clear());
  await act(async () => {
    late();
    await filling;
  });
  expect(result.current.chosen.size).toBe(0);
  expect(result.current.filling).toBe(false);
});

it("says that it failed and keeps what was chosen", async () => {
  const { result } = open();
  act(() => result.current.choose(["a"], true));
  await act(() => result.current.fill(() => Promise.reject(new Error("away"))));
  expect(onFail).toHaveBeenCalledOnce();
  expect([...result.current.chosen]).toEqual(["a"]);
  expect(result.current.filling).toBe(false);
});
