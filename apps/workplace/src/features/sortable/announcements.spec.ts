import type { Active, DragEndEvent, Over } from "@dnd-kit/core";
import { getNestedTranslation } from "@repo/i18n";
import { describe, expect, it } from "vitest";
import en from "../../locales/en.json";
import { format } from "../profile-data/i18n";
import { dragAnnouncements } from "./announcements";

const announcements = dragAnnouncements(
  (key, values = {}) => format(String(getNestedTranslation(en, key)), values),
  (id) => ({ "id-1": "Acme" })[id] ?? "?",
);

const event = (index?: number) =>
  ({
    active: { id: "id-1" } as Active,
    over:
      index === undefined
        ? null
        : ({ id: "id-2", data: { current: { sortable: { index, items: ["id-1", "id-2", "id-3"] } } } } as unknown as Over),
  }) as DragEndEvent;

describe("dragAnnouncements", () => {
  it.each([
    ["is lifted", announcements.onDragStart(event()), "Acme lifted."],
    ["is over another place", announcements.onDragOver(event(1)), "Acme: position 2 of 3."],
    ["is over nothing", announcements.onDragOver(event()), undefined],
    ["is dropped", announcements.onDragEnd(event(2)), "Acme dropped. Position 3 of 3."],
    ["is dropped outside", announcements.onDragEnd(event()), "Acme is back in its place."],
    ["is let go with Escape", announcements.onDragCancel(event(1)), "Acme is back in its place."],
  ])("names the item and its place when it %s", (_when, said, expected) => {
    expect(said).toBe(expected);
  });
});
