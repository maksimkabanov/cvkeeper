# 28. Editing on the page

The mode "Page" works on a computer; how it is built is in `apps/workplace/AGENTS.md`, Editing on the page. Left, one PR:

- **Phones:** a tap opens the fields at the bottom already, but tags and dates are small to hit.
- **The keyboard:** reaching and changing an entry without a mouse.

Decisions that stay:

- **No typing into the page itself** (`contenteditable`). Much of what it shows is computed (dates, durations, a language
  with its level), and a paragraph may be split between two pages.
- Sections keep the order of the template; moving them is not part of this.
