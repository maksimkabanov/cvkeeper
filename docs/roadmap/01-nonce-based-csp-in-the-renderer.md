# 1. Nonce-based CSP in the renderer

The preview document's CSP allows `script-src 'unsafe-inline'` because the paginator script is inlined. That is fine
for built-in templates but not once users write templates (item 8): a `<script>` in a template would run.

Needed only before item 8, so it waits for it.

- Generate a nonce per document; the paginator script gets it, the CSP becomes `script-src 'nonce-...'`.
- Tests: a document whose template holds an inline script or an `on*` handler does not run it (preview and print).
