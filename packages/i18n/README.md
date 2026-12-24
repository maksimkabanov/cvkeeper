# @repo/i18n

Translations for the site and the app in English, Spanish, French, Portuguese and Russian.

- `I18nProvider` and `useTranslation` for React components.
- `createTranslationsFetcher` for code that runs on the server.
- `Locale`, `locales` and `isLocale` as the one list of languages.
- `preferredLocale`: the language of a visitor whose address names none, from the languages of their browser.

Each app keeps its own dictionaries. The workplace downloads one at a time, `web` keeps all of them in the memory of its
server: the browser gets only the texts of its page.
