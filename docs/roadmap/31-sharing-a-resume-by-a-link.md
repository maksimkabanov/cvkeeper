# 31. Sharing a resume by a link

The user picks a profile, a template and its settings and gets a link to an HTML page of the resume, without a PDF to
download. The page has the cvkeeper logo, which leads to the home page.

## Decisions

- **A link shows a snapshot**, not the live profile: an unfinished edit must not appear to a reader. "Update" puts the
  current profile behind the same address. A table of its own in `api`, not `Resume`, which always shows the live profile.
- **Two kinds of access:** everyone with the link (the default) or signed-in users only. The second is a weak
  protection, as anyone can sign up, and the interface says so. After signing in the reader comes back to the resume.
- **The owner chooses what is shown:** switches for the phone, the email, the photo and the references. The phone and the
  references (data of other people) are hidden by default. `api` cuts them from the snapshot; CSS hides nothing.
- **The address is `/r/<random code>`** of at least 128 bits, without a name in it. A page of `web`, as the workplace is
  too heavy for a reader. An unknown, closed or blocked link gets the same 404.
- **The resume is shown in a sandboxed iframe** without `allow-same-origin`: the session cookie belongs to the same site.
- **No search engines:** `X-Robots-Tag: noindex, nofollow`. Not `robots.txt`: a crawler kept out would never see
  `noindex` and could still list the address. The link preview in messengers is neutral, without the name.
- **A small cache in the memory of `api`, no Redis.** Strangers open links, so a page is made once for every version of a
  link and a few at once. The link itself is read on every request, as a closed one must stop working at once, and
  answers are `private, no-store`: Cloudflare keeps none.
- **The browser asks for the page, not the server of `web`**, or `api` would count all readers as one IP address.
- **No button for a PDF.** Printing from the browser cannot be prevented, and we do not promise it.
- Deleting the profile, after a warning, or the account closes its links.
- Against abuse: "Report this page", blocking by an admin, a limit of active links (5), a limit
  of requests.
- The section is called "Resume links", not "Public resumes": a link may be for signed-in users only.

## Left, one PR each

1. Blocking by an admin, of the user and not of one link, or a new one is a click away. Only `auth` knows who is an admin,
   so it asks `api` with a token for this purpose, as for the limits. Must be in place before the third step.
2. `web`: the page `/r/...` over `GET /api/shared-resumes/:code`, `noindex`, the report of a page; the privacy policy says
   that search engines are asked to stay out.
3. `workplace`: "Share" next to printing, the section with the links, the return after signing in, translations; the
   texts of the site.

## Later, when people ask

An expiry date, a count of views without IP addresses, a note on whom a link is for, a password, letting search engines
in, an address of one's own.
