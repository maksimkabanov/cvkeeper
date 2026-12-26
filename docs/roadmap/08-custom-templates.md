# 8. Custom templates

A copy of a built-in template's `template.hbs`, `style.css` and fonts that the user edits. It has no settings panel
(the resume language still applies: it sets the labels); it is only validated.

Decided on 2026-12-26: the editor below is not the first step, as managers do not write HTML. The first company that asks for a
template of its own sends an example, and we make the template for it. Open: where such a template is kept, as this
repository is public and its name and look belong to the company.

- **Editor:** CodeMirror with HBS and CSS tabs beside a live preview on the sample resume or a chosen profile; errors
  with line and column.
- **Validation** (a renderer endpoint), on save and as the user types:
  1. `Handlebars.parse` syntax errors.
  2. AST walk: no `{{{ }}}` or `{{& }}` (unescaped output would let resume data, e.g. from a parsed file, inject
     script into a colleague's preview), no unknown helpers or partials; prototype access stays off (test it).
  3. HTML check: no `<script>`, `on*` attributes, `<iframe>`, `<object>`, `<embed>`, `<link>`, `<meta>`, `<base>`,
     `<form>`, `javascript:` URLs; in CSS no `@import` and no external `url()`.
  4. A trial render of the sample resume: runtime errors and a cap on output size.
  5. Warnings that do not block saving: the root lacks `class="cv ..."`, no `data-pg-*` attributes (page breaks),
     tag separators hidden (ATS parsing).
  6. Limits: `hbs` and `css` up to 100 KB each; template count by plan.
- **Rendering:** `api` sends the template source with the render request (about 15 KB); the renderer keeps an LRU
  cache of compiled templates by SHA-256.
- **The view model becomes a public contract.** A template stores the `viewModelVersion` it was written for. Fields
  may be added freely; renaming or removing one needs a new version with an adapter for older templates. A custom
  template is a snapshot: later changes to its base template do not reach it.
