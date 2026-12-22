# 26. Launch checklist

Checked on production on 2026-12-21. A step is deleted once it is done; the item goes away with the last one.

**Must be done**

- [ ] **Check our own mail server with Gmail.** It sends password resets, and sign-up codes after the first 90 of a day. SPF,
  DKIM and DMARC must say `PASS`, and the mail must not land in spam (`deploy/README.md`).
- [ ] **Walk the whole way on a real phone, from a link opened inside the LinkedIn app:** sign up, import a PDF, edit,
  download the PDF. The download is a `blob:` link (`downloadBlob`), which browsers inside apps often ignore. If it fails
  there, tell the user to open the page in their browser.

**Should be done**

- [ ] **Check what warns us:** the UptimeRobot monitors, the emails of Sentry, the credit and the monthly spend limit of the
  Claude workspace.
- [ ] **Check in the Contabo panel** that Auto Backup is on for the server and its last copy is fresh: until the off-site
  copies are on, it is the only copy outside the server.
- [ ] **Write down the numbers before the post** ([item 20](20-product-analytics.md)), to have something to compare with.
- [ ] **Look at the link in LinkedIn's Post Inspector,** which also refreshes a preview LinkedIn has kept.

**On the day of the post** merge only fixes: until [item 29](29-staging-and-releases-by-command.md) every merge goes live
by itself.
