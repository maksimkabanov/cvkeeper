-- AlterTable
ALTER TABLE "ProfileData" ADD COLUMN     "look" JSONB;

-- AlterTable
ALTER TABLE "ResumeLink" ADD COLUMN     "followsProfile" BOOLEAN NOT NULL DEFAULT false;
