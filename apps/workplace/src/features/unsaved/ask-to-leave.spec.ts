import { modals } from "@mantine/modals";
import { afterEach, describe, expect, it, vi } from "vitest";
import en from "../../locales/en.json";
import es from "../../locales/es.json";
import ru from "../../locales/ru.json";
import { holdUnsaved, mayLeave } from "./ask-to-leave";

const t = (key: string) => key;

describe("mayLeave", () => {
  afterEach(() => vi.restoreAllMocks());

  const answer = (how: "confirm" | "close") =>
    vi.spyOn(modals, "openConfirmModal").mockImplementation((props) => {
      // As Mantine does: a confirmed modal is closed too
      if (how === "confirm") props.onConfirm?.();
      props.onClose?.();
      return "modal";
    });

  it("does not ask when nothing is unsaved", async () => {
    const open = answer("close");
    expect(await mayLeave(t)).toBe(true);
    expect(open).not.toHaveBeenCalled();
  });

  it.each([
    ["confirm", true],
    ["close", false],
  ] as const)("asks about unsaved changes: %s gives %s", async (how, expected) => {
    const open = answer(how);
    const release = holdUnsaved();
    expect(await mayLeave(t)).toBe(expected);
    expect(open).toHaveBeenCalledOnce();
    release();
  });

  it("stops asking once the changes are saved", async () => {
    const open = answer("close");
    holdUnsaved()();
    expect(await mayLeave(t)).toBe(true);
    expect(open).not.toHaveBeenCalled();
  });
});

describe("translations", () => {
  it.each([
    ["ru", ru],
    ["es", es],
  ])("%s has the same keys as en", (_locale, dictionary) => {
    expect(Object.keys(dictionary.unsaved)).toEqual(Object.keys(en.unsaved));
  });
});
