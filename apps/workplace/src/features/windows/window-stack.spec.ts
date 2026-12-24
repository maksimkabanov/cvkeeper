import { describe, expect, it } from "vitest";
import { CLOSES_ITSELF, isTaken, WindowStack } from "./window-stack";

describe("WindowStack", () => {
  it("closes the windows one by one, the last opened first", () => {
    const stack = new WindowStack();
    const closed: string[] = [];
    for (const name of ["print", "offer"]) {
      const remove = stack.add(() => {
        closed.push(name);
        remove();
      });
    }
    stack.closeTop();
    expect(closed).toEqual(["offer"]);
    stack.closeTop();
    stack.closeTop();
    expect(closed).toEqual(["offer", "print"]);
  });

  it("goes on with the others when a window below closes first", () => {
    const stack = new WindowStack();
    const closed: string[] = [];
    const removeFirst = stack.add(() => closed.push("first"));
    stack.add(() => closed.push("second"));
    removeFirst();
    removeFirst();
    stack.closeTop();
    expect(closed).toEqual(["second"]);
  });
});

describe("isTaken", () => {
  const node = (attributes: Record<string, string> = {}) => ({
    getAttribute: (name: string) => attributes[name] ?? null,
  });
  const dialog = node({ "aria-modal": "true" });
  const menu = node({ "data-mantine-escape-popover": "" });
  it.each([
    { name: "a field of a window", path: [node(), dialog], taken: false },
    { name: "the page itself", path: [node()], taken: false },
    { name: "a menu in a window", path: [node(), menu, dialog], taken: true },
    { name: "a window opened from a menu", path: [node(), dialog, menu], taken: false },
    { name: "a dragged row", path: [node({ "data-mantine-stop-propagation": "true" }), dialog], taken: true },
    { name: "a question of `modals`", path: [node(), dialog, node({ [CLOSES_ITSELF]: "true" })], taken: true },
    { name: "a word being composed", path: [node(), dialog], isComposing: true, taken: true },
  ])("is $taken for $name", ({ path, isComposing = false, taken }) => {
    // The window at the end of a path has no attributes
    const event = { isComposing, composedPath: () => [...path, {}] } as unknown as KeyboardEvent;
    expect(isTaken(event)).toBe(taken);
  });
});
