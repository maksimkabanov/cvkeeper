# 31. Rough edges of the editor

Found by walking through the profile editor in December 2026; each was seen in a browser unless noted. One PR each, in
this order. A way back between the forms of the page, "Undo" for every removal, lists that
keep their place and a save that leads to what is to be fixed are done.

1. **One order of windows for Escape.** Three providers put off a flag with `setTimeout`, and dialogs read it in
   `closeOnEscape` (`offering`, `handing`, `sharing`). No failure was seen; a new window can easily bring one. Keep one
   list of open windows, of which Escape closes the last.

Not walked through in a browser: the PDF import, links to resumes, the account page and the sign-in.
