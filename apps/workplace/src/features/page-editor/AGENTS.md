# Editing on the page

The rest of the app is in `apps/workplace/AGENTS.md`.

The mode "Page" of the profile editor (`features/page-editor`, `?view=page`), which a profile opens with. One that says no more
than whose it is (`hasSubstance`) opens with the guide, as a blank page has nothing to click, or with the form where there is no
guide. An address with only a `section` opens the form too.

- No typing into the page itself (`contenteditable`): much of what it shows is computed (dates, durations, a language
  with its level), and a paragraph may be split between two pages.
- The order of sections (`sectionOrder`) is part of the look, so who may not choose the look (`arrangesSections`) does not move
  them. The page marks no headings: `headingsOf` works them out. `isInOrder` refuses a move on a page from before the last one.
- The page says once, when laid out, where its elements are and what they show (`marks`); pointing and clicking are worked
  out in `EditOverlay`, over the iframe. Put no controls into the page: they would move its page breaks.
- The keyboard and screen readers have a button over every entry and heading (`EntryStops`), which the mouse goes through. The form it
  opens keeps Tab inside and gives the focus back to its entry. What a new action on the page does must be in that form too.
- The page is not trusted: `targetOf` turns a mark into fields the editor knows, or into nothing.
- Send the document **as it is**, never through `cleanResume`: the paths count blank items of a list too.
- The page may be a moment older than the document: `samePlace` refuses a click whose lists have changed or
  were reordered since.
- Entries are added, moved and removed through `useEntryActions` and `profile-data/model/entries.ts`, which keep the projects of a
  company among themselves. The buttons over the entry under the mouse are in its form too, as touch has no hover.
- Dragging (`PageDrag`, `model/drop.ts`) is for the mouse only and moves nothing on the page: a line shows the place. Bullets
  and tags have no handle (`dragsByItself`): a press that moves drags them, one that does not is a click. Whatever can be
  dragged needs arrows or a form too, for fingers and the keyboard.
- Nothing may need a hover to be added: "+" on the edge of an entry and the button under a section are for the mouse; on
  phones the form has "add another", and "Add a section" stands below the resume (`missingParts`) on every screen.
- A form opened from another one leads back to it: `Editing.from` (`model/editing.ts`). What a form opens goes through
  `actions.inForm`, what the page opens through `actions`. On phones "back" of the browser does the same (`useBackSteps`).
- A new entry that is left blank goes away when its form closes. After any change of a list the open forms find their
  entries again with `followed`, which knows an entry by being the same object (`followEntry`):
  change a list without copying its entries.
- The small forms are made of the fields of the form (`ItemFields`). A new field of a section goes into its definition, and
  both modes have it.
