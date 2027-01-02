# Links and offers

Rules of `src/resume-links` and `src/offers`, whose pages strangers open.

## Links to resumes

- Managers of a company answer for the links to all its profiles together: take the filter from `ProfileAccess.links`. The routes
  for readers work without an account, so they are limited by IP address.
- A link may have a name (`handles.ts`), which can be guessed while the code cannot: only the owner gives one, and nothing a
  reader gets may tell the code to who has the name. The handle of a deleted owner is kept as a hash, so that old addresses never
  open the resumes of a namesake.
- What a link looks like is asked of `lookOf` only.
- Readers get the profile as it was last saved, so every way to change `ProfileData.content` or `look` changes what they see: the
  workplace must warn the owner before it. What the owner hides is cut from it by `withoutHidden` before the renderer sees
  it: a new part goes into `HIDEABLE_PARTS` and there.
- The answer is JSON with the document inside, not HTML: opened by its address, a page of a stranger would run on our origin.
- `SharedPages` and `SharedCards` keep made pages, preview texts and pictures in memory by the versions (`updatedAt`) of the link and its profile. A closed link must
  stop working at once: read the link on every request and after every wait before answering with its page, and let no
  browser or proxy keep the answer (`no-store`). The privacy policy names `PAGE_KEPT_MS`.
- Every wait for a page (`PageQueue`) must end below the 60 s of the gateway. The privacy policy names `SHARED_PDF_KEPT_MS`.
- `SharedPreviewsService` gives messengers the texts (`link-preview.ts`) and the picture of a link preview: of links open to
  anyone only, even to a signed-in reader, never contacts, and nothing the page does not show. Messengers keep what they
  got, so the address of the picture names the version. The privacy policy lists what a preview holds.
- An admin blocks a user (`User.sharingBlockedAt`), not a link. Every way to show a shared resume must ask `OpenLinks` on
  each request, and a reader gets the same 404 as for a closed link. The block is also kept under the `limitsId`: ask
  `UsersService.isSharingBlocked`, not the user's row, whether the owner may share.

## Offers to clients

- `OfferPerson.content` is a copy of the profile, renewed only when a manager asks for it: never read `ProfileData.content` for what a
  client sees. Deleting the profile takes the person out of all offers.
- Pages and PDFs of a person are kept by `OfferPerson.version`: raise it in every change of what the resume shows.
- `clientName` is a note of the company: no answer to a reader may hold it. Texts about a person are stored as written, and may
  name them: cut them with `anonymize` before a reader gets them.
- Ask `whoAnswers` and `UsersService.blockedAmong` on each request of a reader: an admin may have stopped the owner or the maker.
- Whoever changes an offer holds `lockCompany`.
- Clients get an offer only through `OpenOffers`, on each request: closed, over, blocked and empty ones are the same 404.
- "Download all" is a ZIP written while it is sent (`archiveOf`): never store one.
