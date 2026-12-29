# 37. One look for the site and the app

Decided on 2026-12-29 after a review of every page. The site keeps its structure; the workplace takes over its look, and
four screens are rearranged. Resume templates are not touched. Not chosen: only the look (the screens below would stay as
they are) and a redesign from scratch (the site works well).

Rules for every part:

- The colours, the font and the sign are in `@repo/ui` (`styles.css`, `logo.tsx`); `theme.ts` gives them to Mantine.
- One filled button on a screen: the main action. What is selected is pale teal, never the grey of a disabled button.
- The yellow of the highlighter means "changed for you", as on the site.
- Habits stay: no action moves to another page, addresses stay, the three controls of the list of profiles stay.

One PR for each:

1. The look in the workplace and on the forms of sign-in. Done.
2. Profiles and the editor. "Tailor to a vacancy" is a button on a card and in the toolbar of the editor, not only a line
   of "..."; it stays hidden where it is switched off or not offered. In the editor the tabs, "Template and settings" and the
   hint share one row. On a phone the resume begins in the upper half of the screen. Done.
3. Account. The plan and the language come first; changing the email and the password opens with a button. Done.
4. Company. The list of employees begins at the top: adding stays a button, the rarer ways to add go into a menu, and the
   limit of tailoring for employees leaves the space above the list. Done.
