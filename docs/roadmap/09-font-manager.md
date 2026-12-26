# 9. Font manager

Companies upload their own fonts and use them in presets and custom templates.

- Decided on 2026-12-26: only on request. A company that asks for a font with an open license gets it in the common list.
- woff2, woff, ttf or otf, up to 2 MB a file; a family is a set of variants (400, 400-italic, 700, ...).
- On upload the font is parsed (`fontkit`) and broken files are refused; Chromium also runs web fonts through its
  sanitizer (OTS). The uploader confirms they hold a license for the font.
- Fonts are user data: their storage is backed up.
- **Reaching the renderer:** `api` sends font references `{ family, variant, sha256 }` with the render request. The
  renderer fetches missing files from an internal `api` endpoint and caches them on disk by hash. The preview loads
  them from `/api/render/fonts/u/:sha256`; printing answers them in-process like built-in fonts, so the printed page
  stays offline.
