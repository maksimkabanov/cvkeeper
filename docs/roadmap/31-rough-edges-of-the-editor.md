# 31. Rough edges of the editor

Found by walking through the profile editor in December 2026; each was seen in a browser unless noted. One PR each, in
this order. The first one, a way back between the forms of the page, is done (`apps/workplace/AGENTS.md`, Editing on the
page).

1. **Removing and importing.** The bin of the form (`ArrayEditor`) removes an entry without a question or "Undo", which
   only the page has, and there only for the last removal. Give both modes one way to remove, with "Undo". Importing JSON into an open profile
   shows "Imported with changes" even after "Cancel" (`onImport` of `profile-editor.tsx`): show the report only after
   "Replace".
2. **Lists that keep their place.** `useItemIds` guesses the keys of rows by the length of the list, so a pasted list
   loses the focus. "+" in the menu of sections starts the whole form over (`formVersion`), which folds the open cards.
   Give rows lasting keys and open a new card without a restart. "Page" should open at the section shown in "Form".
3. **Saving that explains itself.** Cmd/Ctrl+S leaves out a tag not finished yet, does nothing in a date like `03.2019`
   before the field is left, and says nothing when saving is off. "Fix 1 problem(s)" should lead to the field. An edited
   tag should keep its place, and a refused duplicate should not vanish.
4. **One order of windows for Escape.** Three providers put off a flag with `setTimeout`, and dialogs read it in
   `closeOnEscape` (`offering`, `handing`, `sharing`). No failure was seen; a new window can easily bring one. Keep one
   list of open windows, of which Escape closes the last.

Not walked through in a browser: the PDF import, links to resumes, the account page and the sign-in.
