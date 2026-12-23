# 32. Waiting for a turn

When the service is busy a person waits for a turn in a queue in the database instead of getting an error. A reload of the
page goes on with the same place, and whoever closed the page leaves the queue. Pages of shared resumes have such a
queue in `api` (`apps/api/AGENTS.md`, Links to resumes); the rest is below.

## Decisions

- **A queue in the database, no "try again later" because it is full.** Floods are stopped by the limits of a user or an
  IP address. The renderer keeps its small limiter in memory: it only protects Chromium behind the queue of `api`.
- **The tab makes up a random ticket** and keeps it in `sessionStorage`: it survives a reload, and a new tab has its own.
- **Closing is not told apart from reloading, but waited out:** the end of the request starts 15 seconds in which the
  reader may come back. No `sendBeacon`, as the server sees a closed connection by itself.
- **What the person sees**, the same everywhere:
  - Never the word "queue" or a place in it: it says nothing about the time and only worries.
  - The first 3 seconds, and any wait of up to 10 seconds: the usual loading text, nothing else.
  - A longer one: "We are very busy right now. Please wait, the resume will open by itself", and under it a rough time:
    "Less than a minute left" or "About {minutes} min left", rounded up. No seconds and no countdown.
  - The time never grows on the screen: when the estimate gets worse, the old text stays.
  - Once shown, the message stays until the end, also after a reload, so that the texts do not flicker.
- **An import of a PDF file is not cancelled by closing the page:** the interface promises that one may leave.

## Left, one PR each

1. `web`: the page `/r/...` sends `ticket` with `GET /api/shared-resumes/:code`, asks again on `waitSeconds` and shows
   the texts above. After a 429 or a lost connection it goes on waiting. The ticket and the time shown last are kept in `sessionStorage`.
2. Printing: the workplace remembers the job and goes on with it after a reload; a print still waiting is cancelled and
   given back 15 seconds after the page is closed, a running one ends. A limit of waiting prints per user replaces
   `QUEUE_MAX` of `PrintQueue`. `GET /api/prints/jobs/:id` tells the time left instead of the place.
3. The import of a file: the time left instead of the place, and no common `QUEUE_MAX`, as a user has one file at a time
   and `SERVICE_READS` limits the day. After this a request without a ticket is not needed either: drop it.
