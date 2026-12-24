import { describe, expect, it } from "vitest";
import { moveEntry, removeEntry } from "../../profile-data/model/entries";
import { setAt } from "../../profile-data/model/document";
import type { JsonResume } from "../../profile-data/model/types";
import {
  addFrom,
  addOnPage,
  closeAll,
  depthOf,
  editFrom,
  editMark,
  followed,
  goBack,
  type EditState,
} from "./editing";
import type { Mark } from "./marks";

const content = {
  work: [
    { id: "a", name: "Acme" },
    { id: "b", name: "Beta" },
    { id: "c", name: "Gamma" },
  ],
  projects: [{ name: "Beta 1", workId: "b", entity: "Beta" }],
} as JsonResume;

const box = { left: 0, top: 0, width: 10, height: 10 };
const mark = (path: string, ...fields: string[]): Mark => ({ ...box, path, fields });
const work = { path: ["work"] };
const ofBeta = { path: ["projects"], workId: "b" };

const open = (path: string, ...fields: string[]) =>
  editMark({ content, editing: undefined }, mark(path, ...fields));
const fill = ({ content: doc, editing }: EditState, path: (string | number)[]): EditState => ({
  content: setAt(doc, path, "Filled"),
  editing,
});
const names = (doc: JsonResume) => doc.work?.map(({ name }) => name);

describe("going back", () => {
  it.each([
    { name: "a job", list: work, after: 1 },
    { name: "a project of the job", list: ofBeta, after: undefined },
  ])("returns from $name left blank to the job it was added from, and removes it", ({ list, after }) => {
    const added = addFrom(open("work[1]", "name"), list, box, after);
    expect(depthOf(added.editing)).toBe(2);
    const back = goBack(added);
    expect(back.editing).toMatchObject({ path: "work[1]", fields: ["name"] });
    expect(back.content).toEqual(content);
  });

  it("keeps what was filled in", () => {
    const back = goBack(fill(addFrom(open("work[1]"), work, box, 1), ["work", 2, "name"]));
    expect(back.editing?.path).toBe("work[1]");
    expect(names(back.content)).toEqual(["Acme", "Beta", "Filled", "Gamma"]);
  });

  it("keeps a new entry whose other fields are open below", () => {
    const added = addFrom(open("work[1]"), work, box, 1);
    const back = goBack(editFrom(added, mark("work[2]", "keywords")));
    expect(back.editing).toMatchObject({ path: "work[2]", added: true });
    expect(back.content.work).toHaveLength(4);
  });

  it("closes all forms at once, with every entry left blank", () => {
    const job = addFrom(open("work[2]"), work, box, 2);
    const id = job.content.work?.[3]?.id;
    const project = addFrom(job, { path: ["projects"], workId: id }, box);
    expect(depthOf(project.editing)).toBe(3);
    expect(closeAll(project)).toEqual({ content, editing: undefined });
  });
});

describe("a click on the page", () => {
  it("replaces the open form and finds its entry after a blank one before it is gone", () => {
    const added = addFrom(open("work[0]"), work, box, 0);
    const clicked = editMark(added, mark("work[3]"));
    expect(clicked.content).toEqual(content);
    expect(clicked.editing).toMatchObject({ path: "work[2]" });
    expect(clicked.editing?.from).toBeUndefined();
  });

  it("on another field of a new entry leaves it new", () => {
    const added = addOnPage({ content, editing: undefined }, work, box);
    const clicked = editMark(added, mark("work[3]", "name"));
    expect(clicked.editing).toMatchObject({ path: "work[3]", fields: ["name"], added: true });
    expect(closeAll(clicked).content).toEqual(content);
  });

  it("keeps a blank job when a project is added to it", () => {
    const job = addOnPage({ content, editing: undefined }, work, box);
    const id = job.content.work?.[3]?.id;
    const project = addOnPage(job, { path: ["projects"], workId: id }, box);
    expect(project.content.projects?.[1]).toMatchObject({ workId: id });
    expect(project.editing?.from?.path).toBe("work[3]");
  });
});

describe("followed", () => {
  it.each([
    { name: "moved", after: moveEntry(content, work, 1, -1), path: "work[0]" },
    { name: "after a removed one", after: removeEntry(content, work, 0), path: "work[0]" },
    { name: "removed", after: removeEntry(content, work, 1), path: undefined },
  ])("finds an entry that was $name", ({ after, path }) => {
    expect(followed(content, after, open("work[1]").editing)?.path).toBe(path);
  });

  it("goes to the form below when the entry is gone", () => {
    const added = addFrom(open("work[1]"), ofBeta, box);
    const after = removeEntry(added.content, ofBeta, 1);
    expect(followed(added.content, after, added.editing)?.path).toBe("work[1]");
  });
});
