# 3. Template presets

A preset is a built-in template with saved settings. It references the built-in template (improvements to the
template reach it) and keeps its own settings.

```
UserTemplate: id, ownerId, name, kind (PRESET | CUSTOM), baseTemplateId,
              settings Json          -- PRESET only
              hbs, css, fonts Json   -- CUSTOM only (item 8)
              viewModelVersion, createdById, createdAt, updatedAt
Resume:       + userTemplateId?      -- templateId stays for built-in templates
```

- Not urgent for individuals: the browser already remembers the last template and its settings.
- The font is already a setting: a short list of checked fonts (Arial, Times New Roman, Roboto, Inter) instead of the
  whole `@fontsource` catalog, as each needs Cyrillic letters and a check of page breaks and PDF text. Companies get
  their own fonts later (item 9).
- The renderer gets `{ templateId: base, settings }` as today, so presets need no renderer change.
