// @vitest-environment happy-dom
import { useState, type ReactNode } from "react";
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ResumeFormProvider, useResumeDocument } from "../../profile-data/components/resume-form";
import { setAt } from "../../profile-data/model/document";
import type { JsonResume } from "../../profile-data/model/types";
import { usePageEditing } from "./use-page-editing";

const stored = {
  work: [{ id: "a", name: "Acme" }, { id: "b", name: "Beta" }],
  languages: [{ language: "English" }],
} as JsonResume;

function Profile({ children }: { children: ReactNode }) {
  const [content, setContent] = useState(stored);
  return (
    <ResumeFormProvider
      content={content}
      change={(path, value) => setContent((doc) => setAt(doc, path, value))}
      update={setContent}
      issues={[]}
      onReached={() => undefined}
      replaced={undefined}
    >
      {children}
    </ResumeFormProvider>
  );
}

const open = () =>
  renderHook(() => ({ page: usePageEditing(), document: useResumeDocument() }), { wrapper: Profile }).result;

afterEach(cleanup);

describe("usePageEditing", () => {
  it.each([
    { list: ["work"], editing: { path: "work[2]", focus: ["work", 2] } },
    // All languages have one form
    { list: ["languages"], editing: { path: "languages", focus: ["languages", 1] } },
    { list: ["basics", "profiles"], editing: { path: "basics", focus: ["basics", "profiles", 0] } },
  ])("opens an entry added to $list", ({ list, editing }) => {
    const shown = open();
    act(() => shown.current.page.add(list));
    expect(shown.current.page.editing).toEqual(editing);
  });

  it("takes an entry left blank away with its form", () => {
    const shown = open();
    act(() => shown.current.page.add(["work"]));
    expect(shown.current.document.content.work).toHaveLength(3);
    act(() => shown.current.page.close());
    expect(shown.current.document.content).toEqual(stored);
  });

  it("keeps an entry that was filled in, on the way back to its section", () => {
    const shown = open();
    act(() => shown.current.page.add(["work"]));
    act(() => shown.current.document.update((doc) => setAt(doc, ["work", 2, "name"], "Gamma")));
    act(() => shown.current.page.edit({ path: "work" }));
    expect(shown.current.document.content.work?.map(({ name }) => name)).toEqual(["Acme", "Beta", "Gamma"]);
    expect(shown.current.page.editing?.path).toBe("work");
  });

  it("opens the block that was clicked though a blank one before it goes", () => {
    const shown = open();
    act(() => shown.current.document.update((doc) => ({ ...doc, work: [{ id: "c" }, ...doc.work!] })));
    act(() => shown.current.page.edit({ path: "work[2]", focus: ["work", 2, "name"] }));
    expect(shown.current.page.editing).toEqual({ path: "work[1]", focus: ["work", 1, "name"] });
  });

  it("closes the form of an entry that is removed", () => {
    const shown = open();
    act(() => shown.current.page.edit({ path: "languages" }));
    act(() => shown.current.page.edit({ path: "work[0]" }));
    act(() => shown.current.page.remove(["work", 0]));
    expect(shown.current.document.content.work?.map(({ name }) => name)).toEqual(["Beta"]);
    expect(shown.current.page.editing).toBeUndefined();
  });
});
