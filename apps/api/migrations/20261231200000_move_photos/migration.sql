-- Takes the photos out of the documents (docs/roadmap/40-photos.md). `updatedAt` stays: nobody has changed a resume.
-- What is no proper base64 stays in its document, which is still read.

-- The release before this one still answers: until the end nobody whose photos move makes a company, and no company goes.
-- Users first, as everywhere.
DO $$ BEGIN
  PERFORM 1 FROM "User" WHERE id IN (SELECT "createdById" FROM "ProfileData" WHERE "organizationId" IS NULL) ORDER BY id FOR SHARE;
  PERFORM 1 FROM "Organization" ORDER BY id FOR KEY SHARE;
END $$;

-- CASE, as the order of conditions in WHERE is not promised, and decode() stops at the first bad text
CREATE FUNCTION pg_temp.photo_of(document jsonb) RETURNS bytea LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE
    WHEN document #>> '{basics,image}' ~ '^data:image/(png|jpeg);base64,([A-Za-z0-9+/]{4})*([A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$'
    THEN decode(split_part(document #>> '{basics,image}', ',', 2), 'base64')
  END
$$;

CREATE TEMP TABLE found_photos AS
SELECT id, kind, "userId", "organizationId", image, encode(sha256(photo), 'hex') AS sha256, photo,
  CASE WHEN image LIKE 'data:image/png%' THEN 'image/png' ELSE 'image/jpeg' END AS type
FROM (
  SELECT id, kind, "userId", "organizationId", document #>> '{basics,image}' AS image, pg_temp.photo_of(document) AS photo
  FROM (
    SELECT id, 'profile' AS kind, CASE WHEN "organizationId" IS NULL THEN "createdById" END AS "userId", "organizationId", content AS document
    FROM "ProfileData"
    UNION ALL
    SELECT r.id, 'revision', NULL, p."organizationId", r.content
    FROM "ProfileRevision" r JOIN "ProfileData" p ON p.id = r."profileDataId"
    UNION ALL
    SELECT r.id, 'base', NULL, p."organizationId", r.base
    FROM "ProfileRevision" r JOIN "ProfileData" p ON p.id = r."profileDataId"
    UNION ALL
    SELECT id, 'draft', NULL, "organizationId", content FROM "ProfileDraft"
    UNION ALL
    SELECT o.id, 'offer', NULL, f."organizationId", o.content
    FROM "OfferPerson" o JOIN "Offer" f ON f.id = o."offerId"
  ) AS documents
) AS photos
WHERE photo IS NOT NULL AND length(photo) > 0 AND num_nonnulls("userId", "organizationId") = 1;

-- Of an earlier day, or they would count against the photos an owner may add in one
INSERT INTO "Photo" (id, type, data, sha256, "userId", "organizationId", "createdAt")
SELECT DISTINCT ON ("userId", "organizationId", sha256)
  gen_random_uuid()::text, type, photo, sha256, "userId", "organizationId", CURRENT_TIMESTAMP - interval '2 days'
FROM found_photos
ON CONFLICT DO NOTHING;

CREATE TEMP TABLE moved_photos AS
SELECT f.id, f.kind, f.image, to_jsonb('/api/photos/' || p.id) AS address
FROM found_photos f JOIN "Photo" p
  ON p.sha256 = f.sha256
  AND p."userId" IS NOT DISTINCT FROM f."userId"
  AND p."organizationId" IS NOT DISTINCT FROM f."organizationId";

-- The photo is compared again: a person may have saved another one meanwhile
UPDATE "ProfileData" d SET content = jsonb_set(d.content, '{basics,image}', m.address)
FROM moved_photos m WHERE m.kind = 'profile' AND m.id = d.id AND d.content #>> '{basics,image}' = m.image;
UPDATE "ProfileRevision" d SET content = jsonb_set(d.content, '{basics,image}', m.address)
FROM moved_photos m WHERE m.kind = 'revision' AND m.id = d.id AND d.content #>> '{basics,image}' = m.image;
UPDATE "ProfileRevision" d SET base = jsonb_set(d.base, '{basics,image}', m.address)
FROM moved_photos m WHERE m.kind = 'base' AND m.id = d.id AND d.base #>> '{basics,image}' = m.image;
UPDATE "ProfileDraft" d SET content = jsonb_set(d.content, '{basics,image}', m.address)
FROM moved_photos m WHERE m.kind = 'draft' AND m.id = d.id AND d.content #>> '{basics,image}' = m.image;
UPDATE "OfferPerson" d SET content = jsonb_set(d.content, '{basics,image}', m.address)
FROM moved_photos m WHERE m.kind = 'offer' AND m.id = d.id AND d.content #>> '{basics,image}' = m.image;