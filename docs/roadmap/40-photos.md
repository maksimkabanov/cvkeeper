# 40. Photos

A photo is written into the document of a profile, so every save sends and stores it again, and so does every copy. It is also
cropped without asking: from the top of a portrait and the left of a landscape picture.

## Decided

Agreed on 2026-12-31.

- **A table of its own in the same Postgres.** Making the photos inside the documents smaller would leave the copies and the
  repeated writes. Files on disk or in S3 need backups and access rules of their own, which pictures of 20–40 KB do not
  justify.
- **The document holds an address,** which browsers show without a change; the api puts the photo in for the renderer and files.
- **Two releases,** as deploys are rolling: the first understands addresses, the second writes them.
- **A photo by a link** to another site is offered no more, as neither PDFs nor links to resumes show it. Old ones stay, with an
  offer to upload the file.
- **Not planned:** photos taken from imported files, removing the background, improving a photo with a model.

## Steps

1. The api keeps photos and understands addresses; previews and PDFs get the photo itself.
2. The editor uploads photos, the api takes photos out of documents it is sent, a migration moves the old ones.
3. A window to crop a photo: move and zoom with a mouse, a finger or the keyboard, with a circle and an upright frame as
   templates show it. 360 px instead of 240. Old photos stay as they are.
4. Measure whether `SearchedProfile` is still needed, and remove it if not.
