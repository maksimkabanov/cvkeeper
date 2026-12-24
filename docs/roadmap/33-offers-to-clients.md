# 33. Offers to clients

A client asks an outsourcing company for people for a project. The company answers with an **offer**: one page behind a
link, with a few resumes that the client opens one by one or downloads together. Such offers usually hold 1–10 people,
and say for each the role, the level, when they can start, how much of their time is free and, often, the rate.

```
Offer:       id, organizationId, code, title, clientName?, intro, contact (name, email), language,
             showRates, access (ANYONE | SIGNED_IN), status (DRAFT | OPEN | CLOSED), expiresAt?,
             templateId, settings, createdById, createdAt, updatedAt
OfferPerson: id, offerId, profileDataId, position, role, summary, availableFrom?, allocation?, rate?, currency?,
             anonymized, content Json, contentUpdatedAt
```

- **The page of the client** needs no account: the name of the company, the text about the project, a card for each
  person, "Open the resume", "Download the PDF" and "Download all". It works on a phone and is not indexed.
- **An offer keeps the resumes as they were when it was sent** (`content`): a later change of a profile must not change
  what a client has seen. The company is told that a profile is newer and may update the offer. This differs from the links
  of individuals, which show the saved profile.
- **Anonymized by default** (`apps/api/AGENTS.md`, Anonymous resumes): in the page, the PDF, their file
  names and the archive. What is hidden is cut in `api` before anything is rendered.
- **`clientName` is internal**, as are notes: the page shows neither. Rates are hidden unless the company turns them on.
- **Closing works at once.** An offer has an end, 30 days by default. Closed, expired and unknown ones answer the same 404.
- **Permission:** managers of the company only. Every person is checked with the access policy of item 6.

## Files and the cache

- Pages and PDFs go through the code of shared resumes: `SharedPages`, a queue of prints that makes one version once for
  all readers, `no-store` for browsers and proxies.
- **"Download all" is one ZIP**, streamed from the PDFs already made and never stored: a stored archive would double the
  space and could outlive a closed offer.
- A PDF is kept for 7 days after it was made, or until its offer closes, and is made again when asked for.
- PDFs of offers share the room of all files (`apps/api/AGENTS.md`, Queues): add their type to `makeRoom`, and raise
  `OWNER_FILES_MAX_BYTES` for a company, whose people make many.

## Later

An answer of the client on the page (interested, wants an interview, no), a notice that an offer was opened, a set of people
suggested from the text of the request (items 27 and 34), one PDF instead of a ZIP.
