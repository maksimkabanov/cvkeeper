# 20. Product analytics

Shows where people stop.

**What the databases tell already,** without a line of code: accounts by day, confirmed ones, those with a profile, those who
imported a PDF or printed one (`UsageCounter`). `Job` rows are deleted, so they cannot be used for this. The first people who
got the link mostly looked at the site and did not sign up.

**What is missing** is everything before the sign-up: how many people came, from where, and how many opened the form.

- Until a tool is chosen, the traffic page of Cloudflare gives the number of visitors.
- Proposed: Cloudflare Web Analytics. It needs no cookies, no service on our server and no new company in the privacy policy.
- **The privacy policy must change first:** it says "There is no analytics and no tracking".
- Then a page for the admin with the steps: account, first profile, PDF import, first print, return after a week.
- Counts only, never resume content.
