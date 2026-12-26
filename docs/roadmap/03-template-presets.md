# 3. Template presets

A preset is a built-in template with saved settings. It references the built-in template (improvements to the
template reach it) and keeps its own settings.

```
UserTemplate: id, ownerId, name, kind (PRESET | CUSTOM), baseTemplateId,
              settings Json          -- PRESET only
              hbs, css, fonts Json   -- CUSTOM only (item 8)
              viewModelVersion, createdById, createdAt, updatedAt
ResumeLink:   + userTemplateId?      -- templateId stays for built-in templates
```

- Decided on 2026-12-26: a company has one look (`Organization.look`), which new profiles start with, instead of presets.
  Several presets for a company come only when one asks for them.
- Not urgent for individuals: the api already remembers the last template and its settings.
- The renderer gets `{ templateId: base, settings }` as today, so presets need no renderer change.
- Limits by plan, a first draft: 2 presets on Free and 10 on Plus; custom templates (item 8) 0 and 3.
