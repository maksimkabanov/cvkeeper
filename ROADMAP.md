# Roadmap

What is planned and not built yet. Order inside a section is priority. An item leaves this file in the pull request that
finishes it.

## Next

### Find and replace across all profiles

Replace a word or phrase everywhere at once, for example `Microfrontends` with `Micro-Frontends`, instead of opening every
profile by hand.

- A resume has no text of its own: it shows a profile (`ProfileData.content`). So the replacement runs over the profiles of
  the organization, and every resume that shows them changes with them.
- The user enters the text to find and its replacement and sees every match first: the profile, the field, before and after.
  Nothing is saved until they confirm, and they can leave out single matches.
- Only text is changed: names, summaries, highlights, keywords and the like. Links, emails, dates, the photo and the ids
  that connect projects to work entries stay as they are.
- The result passes the same validation as a normal save (length limits included). Either all chosen profiles are saved or
  none.
- A profile edited between the preview and the confirmation is not overwritten silently.

To decide before building:

- Letter case and whole words: proposed default is to ignore case and match whole words, with a switch for each.
- Duplicates: what to do when a keyword list already holds the replacement. Proposed: keep one.
- Undo: whether the preview is enough, or the previous version must be restorable.
- Whether titles of profiles and resumes are searched too.

## Later

### Companies

The first version is for individual users, each with a personal organization. The `COMPANY` organization type exists in the
database as groundwork for outsourcing companies that keep the profiles of their people.

- Choosing at sign-in which organization to enter: the personal one or a company the user belongs to.
- Invitations and roles, for company organizations only. Personal profiles stay private in the personal organization.
