# 8. Own templates and fonts

Only on request (decided on 2026-12-26), as managers do not write HTML. A company has one look already, which new profiles start
with (`Organization.look`).

1. **The first company that asks for a template** sends an example, and we make the template for it. Open: where it is kept, as
   this repository is public and the name and look belong to the company.
2. **A company that asks for a font** with an open license gets it in the common list.
3. **An editor and an upload of fonts,** only if the first two are not enough.

## What the editor would need

- **A CSP with a nonce first.** The preview allows `script-src 'unsafe-inline'` because the paginator is inlined. That is fine for our
  templates, not for those of users: a nonce per document, and a test that a `<script>` or an `on*` handler does not run.
- **A copy of a built-in template** (`hbs`, `css`, up to 100 KB each) in a table of its own. Later changes of the built-in one do not
  reach it.
- **Validation in the renderer:** syntax; no `{{{ }}}` or `{{& }}`, unknown helpers or partials; no scripts, `on*`, frames, forms,
  `<link>`, `<meta>`, `<base>` or `javascript:`; in CSS no `@import` and no external `url()`; a trial render with a cap on the output.
  Warnings for a missing root class, page-break attributes and hidden separators of tags.
- **The view model becomes a public contract:** a template stores the version it was written for, and renaming or removing a field
  needs an adapter.
- **Fonts:** woff2, woff, ttf or otf up to 2 MB, parsed on upload, with a confirmation that the uploader holds a license. The renderer
  fetches them from `api` by hash and keeps them on disk, so a printed page stays offline. They need the file storage of
  [item 4](04-job-queue-file-storage-and-tasks-screen.md).
