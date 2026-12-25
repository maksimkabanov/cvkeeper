-- CreateTable
CREATE TABLE "SearchedProfile" (
    "profileDataId" TEXT NOT NULL,
    "content" JSONB NOT NULL,

    CONSTRAINT "SearchedProfile_pkey" PRIMARY KEY ("profileDataId")
);

-- AddForeignKey
ALTER TABLE "SearchedProfile" ADD CONSTRAINT "SearchedProfile_profileDataId_fkey" FOREIGN KEY ("profileDataId") REFERENCES "ProfileData"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- A trigger and not the code: profiles change in several places, and the
-- previous release goes on writing them during a deploy.
CREATE FUNCTION "keepSearchedProfile"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO "SearchedProfile" ("profileDataId", "content")
  VALUES (NEW."id", NEW."content" #- '{basics,image}')
  ON CONFLICT ("profileDataId") DO UPDATE SET "content" = EXCLUDED."content";
  RETURN NULL;
END
$$;

CREATE TRIGGER "ProfileData_keepSearchedProfile"
AFTER INSERT OR UPDATE OF "content", "organizationId" ON "ProfileData"
FOR EACH ROW WHEN (NEW."organizationId" IS NOT NULL)
EXECUTE FUNCTION "keepSearchedProfile"();

-- The profiles companies have already
INSERT INTO "SearchedProfile" ("profileDataId", "content")
SELECT "id", "content" #- '{basics,image}' FROM "ProfileData"
WHERE "organizationId" IS NOT NULL
ON CONFLICT ("profileDataId") DO NOTHING;
