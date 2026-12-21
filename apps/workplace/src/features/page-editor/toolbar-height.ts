/** The toolbar of the profile editor, which sticks to the top. */
export const TOOLBAR_ID = "profile-toolbar";

/** How much of the window the toolbar covers, with some room below: it has two rows on phones. */
export const toolbarHeight = () =>
  (document.getElementById(TOOLBAR_ID)?.offsetHeight ?? 76) + 20;
