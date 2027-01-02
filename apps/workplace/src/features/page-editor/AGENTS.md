# Editing on the page

The mode "Page" of the profile editor (`features/page-editor`, `?view=page`).

- No typing into the page itself (`contenteditable`): much of what it shows is computed (dates, durations, a language
  with its level), and a paragraph may be split between two pages.
- Nothing on the page is dragged, and no section is moved there: the order of sections is in "Template and settings", that of
  bullets and tags in their form.
- The page says once, when laid out, where its elements are and what they show (`marks`); pointing and clicking are worked
  out in `EditOverlay`, over the iframe. Put no controls into the page: they would move its page breaks.
- The keyboard and screen readers have a button over every entry (`EntryStops`), which the mouse goes through. The form it
  opens keeps Tab inside and gives the focus back to its entry. What a new action on the page does must be in that form too.
- The page is not trusted: `targetOf` turns a mark into fields the editor knows, or into nothing.
- Send the document **as it is**, never through `cleanResume`: the paths count blank items of a list too.
- The page may be a moment older than the document: `samePlace` refuses a click whose lists have changed or
  were reordered since.
- Entries are added, moved and removed through `useEntryActions` and `profile-data/model/entries.ts`, which keep the projects of a
  company among themselves.
- Nothing may need a hover to be added: "+" on the edge of an entry and the button under a section are for the mouse; on
  phones the form has "add another", and "Add a section" stands below the resume (`missingParts`) on every screen.
- A new entry that is left blank goes away when its form closes. After any change of a list the open forms find their
  entries again with `followed`, which knows an entry by being the same object (`followEntry`):
  change a list without copying its entries.
