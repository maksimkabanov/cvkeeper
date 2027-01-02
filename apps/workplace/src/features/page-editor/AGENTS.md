# Editing on the page

The rest of the app is in `apps/workplace/AGENTS.md`.

The mode "Page" of the profile editor (`features/page-editor`, `?view=page`), which a profile opens with. One that says no more
than whose it is (`hasSubstance`) opens with the guide, as a blank page has nothing to click, or with the form where there is no
guide. An address with only a `section` opens the form too.

- No typing into the page itself (`contenteditable`): much of what it shows is computed (dates, durations, a language
  with its level), and a paragraph may be split between two pages.
- **One click, one block** (`blockOf` in `model/target.ts`): an entry, the summary, the header, or all of a section whose
  entries are `short`. No smaller targets and no buttons for single fields: the exact place of the click only puts the
  cursor (`focus`). What a block is depends on the section, never on the length of its text.
- The heading of a section opens all of it, and every entry leads back to its section (`parentOf`), however it was opened. The
  button for it stays in sight.
- The forms are those of the form of the profile (`SectionFields`, `WorkEntry`, `ItemFields`). Adding, moving and removing
  belong there: do not give the page its own. It only has the button that adds to a section, as a shortcut for the mouse.
- Nothing on the page is dragged or moved: the order of sections is in "Template and settings", that of entries and bullets in
  their forms.
- The form is a drawer over the menus, so the page stays whole beside it and takes clicks; below `BESIDE` it comes from the
  bottom, and "back" of the browser closes it (`useBackSteps`).
- The page says once, when laid out, where its elements are and what they show (`marks`); pointing and clicking are worked
  out in `EditOverlay`, over the iframe. Put no controls into the page: they would move its page breaks.
- The keyboard and screen readers have a button over every block (`EntryStops`), which the mouse goes through. The drawer
  keeps Tab inside, and the focus goes back to the block.
- The page is not trusted: `blockOf` turns a mark into a place the editor knows, or into nothing.
- Send the document **as it is**, never through `cleanResume`: the paths count blank items of a list too.
- The page may be a moment older than the document: `samePlace` refuses a click whose lists have changed or
  were reordered since.
- An entry left blank goes away when its form is left. After any change of a list the open form finds its entry again with
  `followBlock`, which knows an entry by being the same object: change a list without copying its entries.
- "Add a section" stands below the resume (`missingParts`) on every screen.
