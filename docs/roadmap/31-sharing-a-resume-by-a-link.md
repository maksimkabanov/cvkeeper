# 31. Sharing a resume by a link

The user picks a profile, a template and its settings and gets a link to an HTML page of the resume, without a PDF to
download. The page has the cvkeeper logo, which leads to the home page.

## Decisions

- **A link shows the profile as it was last saved**, not a copy: a copy would be a second version to keep up to date. A
  profile with a link has a small icon in the list and in the editor, which copies, changes or deletes the link.
- **Saving a profile with a link asks first**, as readers see the change at once: save, save as a new profile, or delete
  the link and save. "Do not ask again" is kept in the preferences of the account and can be undone there; the icon
  stays. Find and replace changes profiles too, so it warns as well.
- **Two kinds of access:** everyone with the link (the default) or signed-in users only. The second is a weak
  protection, as anyone can sign up, and the interface says so. After signing in the reader comes back to the resume.
- **The owner chooses what is shown:** switches for the phone, the email, the photo and the references. The phone and the
  references (data of other people) are hidden by default. `api` cuts them from the profile; CSS hides nothing.
- **The address is `/r/<random code>`** of at least 128 bits, without a name in it. A page of `web`, as the workplace is
  too heavy for a reader. An unknown, closed or blocked link gets the same 404.
- **The resume is shown in a sandboxed iframe** without `allow-same-origin`: the session cookie belongs to the same site.
- **No search engines:** `X-Robots-Tag: noindex, nofollow`. Not `robots.txt`: a crawler kept out would never see
  `noindex` and could still list the address. The link preview in messengers is neutral, without the name.
- **A small cache in the memory of `api`, no Redis.** Strangers open links, so a page is made once for every version of a
  link and its profile, and a few at once; readers wait for a turn in the database (item 32). The link itself is read on every request, as a closed one must stop working at once, and
  answers are `private, no-store`: Cloudflare keeps none.
- **The browser asks for the page, not the server of `web`**, or `api` would count all readers as one IP address.
- **No button for a PDF.** Printing from the browser cannot be prevented, and we do not promise it.
- Deleting the profile, after a warning, or the account closes its links.
- Against abuse: the page names an address to report it to, blocking by an admin of the user (not of one link, or a new
  one is a click away), a limit of active links (5), a limit of requests.
- The section is called "Resume links", not "Public resumes": a link may be for signed-in users only.

## Left, one PR each

1. `workplace` and `api`: the links in the interface.
   - "Share" next to printing makes a link with the template and settings chosen there, the access and the hidden parts.
     A user with a block on sharing gets a clear message.
   - A small icon on a profile that has links, in the list and in the editor: copy the address (`/r/<code>`), change or
     delete a link. `GET /api/resume-links` gives all links of the user at once, as there are at most five.
   - The question before saving such a profile, and the warning of find and replace (see Decisions). "Do not ask again"
     needs a field in `UserPreferences` and `UpdatePreferencesDto`, and a switch on the Account page.
   - A warning before deleting a profile that has links.
   - The return to the resume after signing in: "Sign in" of the page `/r/...` (`components/shared-resume.tsx` of `web`)
     leads to the profiles today. Take only an address of the form `/r/<code>` from the query, never any other.
   - Translations, and the texts of the site: the feature is not promised there before this.
2. `api`: drop the columns `content` and `publishedAt` of `ResumeLink` (Pending in `apps/api/AGENTS.md`), once the release
   without them is deployed.

## Later, when people ask

An expiry date, a count of views without IP addresses, a note on whom a link is for, a password, letting search engines
in, an address of one's own.
