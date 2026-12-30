# 38. Order on the page

The page of the profile editor is where people add and edit; the order of things should change there too, without going to
the form or to the settings of the template.

**Today** a section has arrows at its heading, and a panel with them for phones and the keyboard; an entry (a job, a project, a
school) has arrows in `EntryButtons`. The order of bullets and tags changes only in their form.

**Left:** dragging, in two PRs: entries and sections by a handle, then bullets and tags.

## Decided

Agreed on 2026-12-29.

- **Sections:** a handle and arrows at the heading.
- **Entries:** dragged by a handle, beside the arrows they have.
- **Bullets and tags:** dragged right on the page.
- **Arrows stay for phones and the keyboard.** On a phone dragging gets in the way of scrolling.
- **A project moves only inside its own job,** or it would easily end up with another company.

## To keep in mind

- The order of sections belongs to the look of the profile, the order of entries, bullets and tags to its content. Both are saved
  with "Save".
- What the page shows may be a moment older than the document: `samePlace` guards a click, and a drop needs the same.
- Texts for screen readers come from `useDragAccessibility`.
